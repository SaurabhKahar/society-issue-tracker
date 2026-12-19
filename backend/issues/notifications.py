from django.contrib.auth.models import User

from .models import Notification

STATUS_LABELS = {
    'open': 'Open',
    'in_progress': 'In Progress',
    'resolved': 'Resolved',
    'withdrawn': 'Withdrawn',
}


def staff_users():
    return User.objects.filter(is_staff=True, is_active=True)


def approved_residents():
    return (
        User.objects.filter(is_staff=False, is_active=True)
        .exclude(profile__status__in=['pending', 'rejected'])
    )


def notify(users, message, kind='issue', issue=None, skip=None):
    """Create one notification per user. `skip` is the person who did the action."""
    rows = [
        Notification(user=u, message=message[:255], kind=kind, issue=issue)
        for u in users
        if skip is None or u.pk != skip.pk
    ]
    if rows:
        Notification.objects.bulk_create(rows)