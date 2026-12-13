from django.db import migrations


def approve_existing_users(apps, schema_editor):
    User = apps.get_model('auth', 'User')
    Profile = apps.get_model('issues', 'Profile')
    for user in User.objects.filter(is_staff=False, profile__isnull=True):
        Profile.objects.create(user=user, status='approved')


class Migration(migrations.Migration):

    dependencies = [
        ('issues', '0008_profile'),
    ]

    operations = [
        migrations.RunPython(approve_existing_users, migrations.RunPython.noop),
    ]