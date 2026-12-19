import re

from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from rest_framework import generics, serializers, status
from rest_framework.authtoken.models import Token
from rest_framework.authtoken.views import ObtainAuthToken
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.renderers import BrowsableAPIRenderer, JSONRenderer
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from .models import Profile
from .serializers import clean_flat_number, clean_full_name, clean_phone
from .notifications import notify, staff_users


def auth_response(user):
    token, _ = Token.objects.get_or_create(user=user)
    profile = getattr(user, 'profile', None)
    return {
        'token': token.key,
        'username': user.username,
        'is_staff': user.is_staff,
        'must_change_password': bool(profile and profile.must_change_password),
    }


class SignupSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)
    full_name = serializers.CharField(max_length=100)
    flat_number = serializers.CharField(max_length=30)
    phone = serializers.CharField(max_length=20)
    resident_type = serializers.ChoiceField(choices=Profile.RESIDENT_TYPES)
    email = serializers.EmailField()

    class Meta:
        model = User
        fields = [
            'username', 'password', 'full_name', 'flat_number',
            'phone', 'resident_type', 'email',
        ]

    def validate_username(self, value):
        if len(value) < 4:
            raise serializers.ValidationError('Username must be at least 4 characters.')
        if not re.fullmatch(r'[A-Za-z0-9._-]+', value):
            raise serializers.ValidationError(
                'Use only letters, numbers, dot, underscore or dash. No spaces.'
            )
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError('This username is already taken.')
        return value

    def validate_password(self, value):
        validate_password(value)
        return value

    def validate_full_name(self, value):
        return clean_full_name(value)

    def validate_flat_number(self, value):
        return clean_flat_number(value)

    def validate_phone(self, value):
        return clean_phone(value)

    def create(self, validated_data):
        profile_data = {
            key: validated_data.pop(key)
            for key in ['full_name', 'flat_number', 'phone', 'resident_type', 'email']
        }
        with transaction.atomic():
            user = User.objects.create_user(**validated_data)
            Profile.objects.create(user=user, **profile_data)
            notify(
                staff_users(),
                f'New resident waiting for approval: {profile_data["full_name"]} '
                f'(flat {profile_data["flat_number"]}).',
                kind='signup',
            )
        return user


class SignupView(generics.CreateAPIView):
    serializer_class = SignupSerializer
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'auth'

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(
            {
                'detail': 'Account created. Please wait for the admin to approve it, then log in.',
                'pending': True,
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(ObtainAuthToken):
    renderer_classes = [JSONRenderer, BrowsableAPIRenderer]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'auth'

    def post(self, request, *args, **kwargs):
        serializer = self.serializer_class(
            data=request.data, context={'request': request}
        )
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data['user']

        profile = getattr(user, 'profile', None)
        if profile and profile.status == 'pending':
            raise PermissionDenied('Your account is waiting for admin approval.')
        if profile and profile.status == 'rejected':
            raise PermissionDenied(
                'Your registration was not approved. Please contact the society admin.'
            )

        return Response(auth_response(user))


class ChangePasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True)


class ChangePasswordView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'auth'

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = request.user
        current = serializer.validated_data['current_password']
        new = serializer.validated_data['new_password']

        if not user.check_password(current):
            raise ValidationError({'current_password': 'Your current password is not correct.'})
        if current == new:
            raise ValidationError({'new_password': 'Choose a password different from the current one.'})
        try:
            validate_password(new, user)
        except DjangoValidationError as error:
            raise ValidationError({'new_password': list(error.messages)})

        with transaction.atomic():
            user.set_password(new)
            user.save()
            profile = getattr(user, 'profile', None)
            if profile and profile.must_change_password:
                profile.must_change_password = False
                profile.save()
            # End every old login; a fresh token is issued below
            Token.objects.filter(user=user).delete()

        return Response(auth_response(user))