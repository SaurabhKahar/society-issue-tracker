from django.contrib import admin
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from issues.views import IssueViewSet, CommentViewSet, AnnouncementViewSet
from issues.auth_views import SignupView, LoginView

router = DefaultRouter()
router.register('issues', IssueViewSet, basename='issue')
router.register('comments', CommentViewSet, basename='comment')
router.register('announcements', AnnouncementViewSet, basename='announcement')

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include(router.urls)),
    path('api/signup/', SignupView.as_view()),
    path('api/login/', LoginView.as_view()),
]