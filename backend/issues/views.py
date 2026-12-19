import secrets

from django.db import IntegrityError, transaction
from django.db.models import Count
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, mixins, viewsets
from rest_framework.authtoken.models import Token
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import IsAdminUser, IsAuthenticated
from rest_framework.response import Response
from .models import (
    Issue, Comment, MeToo, Announcement, StatusChange, Profile, Notification,
    Poll, PollOption, Vote, Contact,
)
from .notifications import STATUS_LABELS, approved_residents, notify, staff_users
from .serializers import (
    IssueSerializer, CommentSerializer, SocietyIssueSerializer,
    AnnouncementSerializer, StatusChangeSerializer,
    ResidentSerializer, ProfileSerializer, NotificationSerializer,
    PollSerializer, PollCreateSerializer, ContactSerializer,
)


class IssueViewSet(viewsets.ModelViewSet):
    serializer_class = IssueSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ['get', 'post', 'patch', 'head', 'options']

    def get_queryset(self):
        user = self.request.user
        queryset = Issue.objects.all()
        if self.action != 'stats':
            queryset = queryset.prefetch_related('status_changes', 'me_toos')
        if not user.is_staff:
            queryset = queryset.filter(reported_by=user)
        return queryset.order_by('-created_at')

    def perform_create(self, serializer):
        issue = serializer.save(reported_by=self.request.user)
        notify(
            staff_users(),
            f'New issue: "{issue.title}" ({issue.location}) from {self.request.user.username}.',
            issue=issue,
        )

    def perform_update(self, serializer):
        old_status = serializer.instance.status
        old_assigned = serializer.instance.assigned_to
        issue = serializer.save()
        actor = self.request.user

        if issue.status != old_status:
            StatusChange.objects.create(
                issue=issue,
                changed_by=actor,
                old_status=old_status,
                new_status=issue.status,
            )
            notify(
                [issue.reported_by],
                f'Your issue "{issue.title}" is now {STATUS_LABELS[issue.status]}.',
                issue=issue,
                skip=actor,
            )

        if issue.assigned_to and issue.assigned_to != old_assigned:
            notify(
                [issue.reported_by],
                f'Your issue "{issue.title}" was assigned to {issue.assigned_to}.',
                issue=issue,
                skip=actor,
            )

    @action(detail=False, methods=['get'])
    def stats(self, request):
        rows = self.get_queryset().order_by().values('status').annotate(n=Count('id'))
        counts = {row['status']: row['n'] for row in rows}
        return Response({
            'total': sum(counts.values()),
            'open': counts.get('open', 0),
            'in_progress': counts.get('in_progress', 0),
            'resolved': counts.get('resolved', 0),
            'withdrawn': counts.get('withdrawn', 0),
        })

    @action(detail=True, methods=['post'])
    def withdraw(self, request, pk=None):
        issue = self.get_object()
        if request.user.is_staff:
            raise PermissionDenied('Only the resident can withdraw an issue.')
        if issue.status != 'open':
            raise PermissionDenied('You can only withdraw an issue while it is Open.')
        reason = request.data.get('reason', '').strip()
        if not reason:
            raise ValidationError({'reason': 'Please give a reason.'})
        old_status = issue.status
        issue.status = 'withdrawn'
        issue.withdraw_reason = reason
        issue.save()
        StatusChange.objects.create(
            issue=issue,
            changed_by=request.user,
            old_status=old_status,
            new_status='withdrawn',
        )
        notify(
            staff_users(),
            f'{request.user.username} withdrew "{issue.title}".',
            issue=issue,
        )
        return Response(self.get_serializer(issue).data)

    @action(detail=True, methods=['get'])
    def history(self, request, pk=None):
        issue = self.get_object()
        serializer = StatusChangeSerializer(issue.status_changes.all(), many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def society(self, request):
        issues = (
            Issue.objects.filter(status__in=['open', 'in_progress'])
            .exclude(reported_by=request.user)
            .order_by('-created_at')
        )
        serializer = SocietyIssueSerializer(
            issues, many=True, context={'request': request}
        )
        return Response(serializer.data)

    @action(detail=True, methods=['post'])
    def me_too(self, request, pk=None):
        issue = get_object_or_404(Issue, pk=pk)
        if request.user.is_staff:
            raise PermissionDenied('Only residents can use Me too.')
        if issue.reported_by == request.user:
            raise PermissionDenied('This is your own issue.')
        if issue.status not in ['open', 'in_progress']:
            raise PermissionDenied('This issue is no longer active.')
        existing = MeToo.objects.filter(issue=issue, user=request.user)
        if existing.exists():
            existing.delete()
        else:
            MeToo.objects.create(issue=issue, user=request.user)
        return Response({'me_too_count': issue.me_toos.count()})


class CommentViewSet(mixins.ListModelMixin, mixins.CreateModelMixin, viewsets.GenericViewSet):
    serializer_class = CommentSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        queryset = Comment.objects.all()
        if not user.is_staff:
            queryset = queryset.filter(issue__reported_by=user)
        issue_id = self.request.query_params.get('issue')
        if issue_id:
            queryset = queryset.filter(issue_id=issue_id)
        return queryset

    def perform_create(self, serializer):
        user = self.request.user
        comment = serializer.save(author=user)
        issue = comment.issue
        if user.is_staff:
            notify(
                [issue.reported_by],
                f'The admin commented on your issue "{issue.title}".',
                issue=issue,
                skip=user,
            )
        else:
            notify(
                staff_users(),
                f'{user.username} commented on "{issue.title}".',
                issue=issue,
            )


class AnnouncementViewSet(mixins.ListModelMixin, mixins.CreateModelMixin, viewsets.GenericViewSet):
    queryset = Announcement.objects.all()
    serializer_class = AnnouncementSerializer
    permission_classes = [IsAuthenticated]

    def perform_create(self, serializer):
        if not self.request.user.is_staff:
            raise PermissionDenied('Only the admin can post announcements.')
        announcement = serializer.save(created_by=self.request.user)
        notify(
            approved_residents(),
            f'New announcement: {announcement.title}',
            kind='announcement',
        )

    @action(detail=True, methods=['post'])
    def end(self, request, pk=None):
        if not request.user.is_staff:
            raise PermissionDenied('Only the admin can end announcements.')
        announcement = self.get_object()
        if not announcement.is_active:
            raise ValidationError({'detail': 'This announcement has already ended.'})
        announcement.is_active = False
        announcement.ended_at = timezone.now()
        announcement.save()
        return Response(self.get_serializer(announcement).data)


TEMP_PASSWORD_CHARS = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'


def generate_temp_password():
    # No look-alike characters (0/O, 1/l/I), so it is easy to read out loud
    return ''.join(secrets.choice(TEMP_PASSWORD_CHARS) for _ in range(10))


class ResidentViewSet(mixins.ListModelMixin, viewsets.GenericViewSet):
    serializer_class = ResidentSerializer
    permission_classes = [IsAdminUser]

    def get_queryset(self):
        queryset = Profile.objects.select_related(
            'user', 'decided_by', 'password_reset_by'
        ).order_by('-created_at')
        status_filter = self.request.query_params.get('status')
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        return queryset

    def _decide(self, request, new_status):
        profile = self.get_object()
        profile.status = new_status
        profile.decided_by = request.user
        profile.decided_at = timezone.now()
        profile.save()
        return Response(self.get_serializer(profile).data)

    @action(detail=True, methods=['post'])
    def approve(self, request, pk=None):
        return self._decide(request, 'approved')

    @action(detail=True, methods=['post'])
    def reject(self, request, pk=None):
        return self._decide(request, 'rejected')

    @action(detail=True, methods=['post'])
    def reset_password(self, request, pk=None):
        profile = self.get_object()
        if profile.status != 'approved':
            raise ValidationError('Only approved residents can have their password reset.')

        temporary = generate_temp_password()
        user = profile.user
        with transaction.atomic():
            user.set_password(temporary)
            user.save()
            Token.objects.filter(user=user).delete()
            profile.must_change_password = True
            profile.password_reset_at = timezone.now()
            profile.password_reset_by = request.user
            profile.save()

        return Response({
            'username': user.username,
            'temporary_password': temporary,
        })


class MyProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = ProfileSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ['get', 'patch', 'head', 'options']

    def get_object(self):
        return get_object_or_404(Profile, user=self.request.user)


class NotificationViewSet(viewsets.GenericViewSet):
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Notification.objects.filter(user=self.request.user)

    def list(self, request):
        queryset = self.get_queryset()
        unread = queryset.filter(is_read=False).count()
        items = NotificationSerializer(queryset[:30], many=True).data
        return Response({'unread': unread, 'items': items})

    @action(detail=True, methods=['post'])
    def read(self, request, pk=None):
        notification = self.get_object()
        notification.is_read = True
        notification.save()
        return Response({'id': notification.id, 'is_read': True})

    @action(detail=False, methods=['post'])
    def read_all(self, request):
        self.get_queryset().filter(is_read=False).update(is_read=True)
        return Response({'unread': 0})



class PollViewSet(mixins.ListModelMixin, mixins.CreateModelMixin, viewsets.GenericViewSet):
    serializer_class = PollSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Poll.objects.select_related('created_by').prefetch_related('options', 'votes')

    def create(self, request, *args, **kwargs):
        if not request.user.is_staff:
            raise PermissionDenied('Only the admin can create polls.')
        form = PollCreateSerializer(data=request.data)
        form.is_valid(raise_exception=True)
        data = form.validated_data
        with transaction.atomic():
            poll = Poll.objects.create(
                question=data['question'],
                closes_at=data.get('closes_at'),
                created_by=request.user,
            )
            PollOption.objects.bulk_create(
                [PollOption(poll=poll, text=text) for text in data['options']]
            )
        notify(approved_residents(), f'New poll: {poll.question}', kind='poll')
        poll = self.get_queryset().get(pk=poll.pk)
        return Response(self.get_serializer(poll).data, status=201)

    @action(detail=True, methods=['post'])
    def vote(self, request, pk=None):
        poll = self.get_object()
        if request.user.is_staff:
            raise PermissionDenied('Only residents can vote.')
        if self.get_serializer(poll).get_status(poll) != 'active':
            raise ValidationError('This poll is closed.')
        try:
            option_id = int(request.data.get('option'))
        except (TypeError, ValueError):
            raise ValidationError('Please choose an option.')
        option = poll.options.filter(pk=option_id).first()
        if option is None:
            raise ValidationError('That option does not belong to this poll.')
        if Vote.objects.filter(poll=poll, user=request.user).exists():
            raise ValidationError('You have already voted in this poll.')
        try:
            with transaction.atomic():
                Vote.objects.create(poll=poll, option=option, user=request.user)
        except IntegrityError:
            raise ValidationError('You have already voted in this poll.')
        poll = self.get_queryset().get(pk=poll.pk)
        return Response(self.get_serializer(poll).data)

    @action(detail=True, methods=['post'])
    def end(self, request, pk=None):
        if not request.user.is_staff:
            raise PermissionDenied('Only the admin can end a poll.')
        poll = self.get_object()
        if not poll.is_active:
            raise ValidationError('This poll has already ended.')
        poll.is_active = False
        poll.ended_at = timezone.now()
        poll.save()
        poll = self.get_queryset().get(pk=poll.pk)
        return Response(self.get_serializer(poll).data)


class ContactViewSet(
    mixins.ListModelMixin, mixins.CreateModelMixin, mixins.UpdateModelMixin,
    viewsets.GenericViewSet,
):
    serializer_class = ContactSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ['get', 'post', 'patch', 'head', 'options']

    def get_queryset(self):
        queryset = Contact.objects.all()
        if not self.request.user.is_staff:
            queryset = queryset.filter(is_active=True)
        return queryset

    def _admin_only(self):
        if not self.request.user.is_staff:
            raise PermissionDenied('Only the admin can change the directory.')

    def perform_create(self, serializer):
        self._admin_only()
        serializer.save()

    def perform_update(self, serializer):
        self._admin_only()
        serializer.save()