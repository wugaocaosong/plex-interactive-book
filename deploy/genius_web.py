"""Only for the local, loopback-bound API behind the Genius gateway."""
from werkzeug.middleware.proxy_fix import ProxyFix
from app import create_app

application = create_app("production")
application.wsgi_app = ProxyFix(application.wsgi_app, x_for=1)
