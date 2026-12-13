from rest_framework.authentication import TokenAuthentication
from rest_framework.exceptions import AuthenticationFailed


class ApprovedTokenAuthentication(TokenAuthentication):
    def authenticate_credentials(self, key):
        user, token = super().authenticate_credentials(key)
        profile = getattr(user, 'profile', None)
        if profile and profile.status != 'approved':
            raise AuthenticationFailed('Your account is not approved.')
        return user, token