from django.contrib import admin
from .models import Issue, Profile


@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'full_name', 'flat_number', 'phone', 'resident_type', 'status')
    list_filter = ('status', 'resident_type')
    search_fields = ('user__username', 'full_name', 'flat_number', 'phone', 'email')


admin.site.register(Issue)