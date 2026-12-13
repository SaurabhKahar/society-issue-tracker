import re

from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from rest_framework import generics, serializers, status
from rest_framework.authtoken.models import Token
from rest_framework.authtoken.views import ObtainAuthToken
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import AllowAny
from rest_framework.renderers import BrowsableAPIRenderer, JSONRenderer
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle

from .models import Profile
from .serializers import clean_flat_number, clean_full_name, clean_phone


def auth_response(user):
    token, _ = Token.objects.get_or_create(user=user)
    return {
        'token': token.key,
        'username': user.username,
        'is_staff': user.is_staff,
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