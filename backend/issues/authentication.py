from rest_framework.authentication import TokenAuthentication
from rest_framework.exceptions import AuthenticationFailed

# While a temporary password is active, only this address works
ALLOWED_WHEN_PASSWORD_CHANGE_REQUIRED = ('/api/change-password',)


class ApprovedTokenAuthentication(TokenAuthentication):
    def authenticate(self, request):
        result = super().authenticate(request)
        if result is None:
            return None

        user, token = result
        profile = getattr(user, 'profile', None)
        if profile and profile.must_change_password:
            path = request.path.rstrip('/')
            if path not in ALLOWED_WHEN_PASSWORD_CHANGE_REQUIRED:
                raise AuthenticationFailed(
                    'You must change your temporary password first.'
                )
        return result

    def authenticate_credentials(self, key):
        user, token = super().authenticate_credentials(key)
        profile = getattr(user, 'profile', None)
        if profile and profile.status != 'approved':
            raise AuthenticationFailed('Your account is not approved.')
        return user, token