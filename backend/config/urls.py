from django.contrib import admin
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from issues.views import (
    IssueViewSet, CommentViewSet, AnnouncementViewSet,
    ResidentViewSet, MyProfileView, NotificationViewSet,
    PollViewSet, ContactViewSet,
)
from issues.auth_views import SignupView, LoginView, ChangePasswordView

router = DefaultRouter()
router.register('issues', IssueViewSet, basename='issue')
router.register('comments', CommentViewSet, basename='comment')
router.register('announcements', AnnouncementViewSet, basename='announcement')
router.register('residents', ResidentViewSet, basename='resident')
router.register('notifications', NotificationViewSet, basename='notification')
router.register('polls', PollViewSet, basename='poll')
router.register('contacts', ContactViewSet, basename='contact')

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include(router.urls)),
    path('api/signup/', SignupView.as_view()),
    path('api/login/', LoginView.as_view()),
    path('api/profile/', MyProfileView.as_view()),
    path('api/change-password/', ChangePasswordView.as_view()),
]