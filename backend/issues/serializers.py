import re

from django.utils import timezone
from rest_framework import serializers

from .models import Issue, Comment, Announcement, StatusChange, Profile, Notification

def clean_phone(value):
    value = re.sub(r'[\s-]', '', value)
    if not re.fullmatch(r'\d{10}', value):
        raise serializers.ValidationError('Enter a 10-digit phone number.')
    return value


def clean_full_name(value):
    value = ' '.join(value.split())
    if len(value) < 2:
        raise serializers.ValidationError('Please enter your full name.')
    return value


def clean_flat_number(value):
    value = ' '.join(value.split())
    if not value:
        raise serializers.ValidationError('Please enter your flat number.')
    return value


class IssueSerializer(serializers.ModelSerializer):
    reported_by = serializers.ReadOnlyField(source='reported_by.username')
    me_too_count = serializers.SerializerMethodField()
    resolved_at = serializers.SerializerMethodField()

    class Meta:
        model = Issue
        fields = [
            'id', 'title', 'description', 'category', 'location',
            'status', 'priority', 'assigned_to', 'withdraw_reason',
            'me_too_count', 'reported_by', 'created_at', 'updated_at',
            'resolved_at',
        ]
        read_only_fields = ['withdraw_reason']

    def validate_status(self, value):
        request = self.context['request']
        if not request.user.is_staff:
            raise serializers.ValidationError('Only the admin can change the status.')
        if value == 'withdrawn':
            raise serializers.ValidationError('Only the resident can withdraw an issue.')
        return value

    def validate_priority(self, value):
        if not self.context['request'].user.is_staff:
            raise serializers.ValidationError('Only the admin can set the priority.')
        return value

    def validate_assigned_to(self, value):
        if not self.context['request'].user.is_staff:
            raise serializers.ValidationError('Only the admin can assign an issue.')
        return ' '.join(value.split())

    def get_me_too_count(self, obj):
        return obj.me_toos.count()

    def get_resolved_at(self, obj):
        if obj.status != 'resolved':
            return None
        times = [c.created_at for c in obj.status_changes.all() if c.new_status == 'resolved']
        return max(times) if times else None


class CommentSerializer(serializers.ModelSerializer):
    author = serializers.ReadOnlyField(source='author.username')
    author_is_staff = serializers.ReadOnlyField(source='author.is_staff')

    class Meta:
        model = Comment
        fields = ['id', 'issue', 'author', 'author_is_staff', 'text', 'created_at']

    def validate_issue(self, issue):
        user = self.context['request'].user
        if not user.is_staff and issue.reported_by != user:
            raise serializers.ValidationError('You can only comment on your own issues.')
        return issue


class SocietyIssueSerializer(serializers.ModelSerializer):
    me_too_count = serializers.SerializerMethodField()
    i_said_me_too = serializers.SerializerMethodField()

    class Meta:
        model = Issue
        fields = [
            'id', 'title', 'category', 'location', 'status',
            'me_too_count', 'i_said_me_too', 'created_at',
        ]

    def get_me_too_count(self, obj):
        return obj.me_toos.count()

    def get_i_said_me_too(self, obj):
        user = self.context['request'].user
        return obj.me_toos.filter(user=user).exists()


class AnnouncementSerializer(serializers.ModelSerializer):
    created_by = serializers.ReadOnlyField(source='created_by.username')
    status = serializers.SerializerMethodField()

    class Meta:
        model = Announcement
        fields = [
            'id', 'title', 'message', 'valid_until', 'is_active',
            'status', 'created_by', 'created_at', 'ended_at',
        ]
        read_only_fields = ['is_active', 'ended_at']

    def get_status(self, obj):
        if not obj.is_active:
            return 'ended'
        if obj.valid_until and obj.valid_until < timezone.now():
            return 'expired'
        return 'active'


class StatusChangeSerializer(serializers.ModelSerializer):
    changed_by = serializers.ReadOnlyField(source='changed_by.username')

    class Meta:
        model = StatusChange
        fields = ['id', 'changed_by', 'old_status', 'new_status', 'created_at']


class ProfileSerializer(serializers.ModelSerializer):
    """A resident's own profile (read and edit)."""
    username = serializers.ReadOnlyField(source='user.username')

    class Meta:
        model = Profile
        fields = [
            'username', 'full_name', 'flat_number', 'phone',
            'resident_type', 'email', 'status',
        ]
        read_only_fields = ['status']
        extra_kwargs = {
            'full_name': {'allow_blank': False},
            'flat_number': {'allow_blank': False},
            'phone': {'allow_blank': False},
            'resident_type': {'allow_blank': False},
            'email': {'allow_blank': False},
        }

    def validate_full_name(self, value):
        return clean_full_name(value)

    def validate_phone(self, value):
        return clean_phone(value)

    def validate_flat_number(self, value):
        value = clean_flat_number(value)
        current = self.instance.flat_number if self.instance else ''
        if current and value.lower() != current.lower():
            raise serializers.ValidationError(
                'Your flat number cannot be changed here. Please ask the admin.'
            )
        return value


class ResidentSerializer(serializers.ModelSerializer):
    """What the admin sees about each resident."""
    username = serializers.ReadOnlyField(source='user.username')
    joined = serializers.ReadOnlyField(source='user.date_joined')
    decided_by = serializers.SerializerMethodField()
    password_reset_by = serializers.SerializerMethodField()

    class Meta:
        model = Profile
        fields = [
            'id', 'username', 'full_name', 'flat_number', 'phone',
            'resident_type', 'email', 'status',
            'joined', 'decided_by', 'decided_at',
            'must_change_password', 'password_reset_at', 'password_reset_by',
        ]

    def get_decided_by(self, obj):
        return obj.decided_by.username if obj.decided_by else None

    def get_password_reset_by(self, obj):
        return obj.password_reset_by.username if obj.password_reset_by else None


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ['id', 'message', 'kind', 'issue', 'is_read', 'created_at']