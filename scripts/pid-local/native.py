"""Local Flask workers. Keep the two apps in independent processes and databases."""
import os
from pathlib import Path
import secrets
import sqlite3
import sys
import threading

service, source, store = sys.argv[1:4]
root = Path(source).resolve()
data = Path(store).resolve()
database = data / (service + '.sqlite')
key = sys.stdin.readline().strip()
if not key or service not in ('link','plex','omnia'):
    raise RuntimeError('Launcher required')
original = root / ('instance/link.db' if service == 'link' else 'instance/learning_system.db')
if service == 'omnia':
    original = root / 'learning.sqlite'
if not database.exists() and original.exists():
    with sqlite3.connect(original.as_uri() + '?mode=ro', uri=True) as src, sqlite3.connect(database.with_suffix('.tmp')) as dst:
        src.backup(dst)
    src.close()
    dst.close()
    database.with_suffix('.tmp').replace(database)
if service == 'omnia':
    sys.exit(0)

os.chdir(root)
sys.path.insert(0, str(root))
os.environ.update(DATABASE_URL='sqlite:///' + database.as_posix(), PYTHON_DOTENV_DISABLED='1',
                  JWT_SECRET_KEY=secrets.token_hex(48), SECRET_KEY=secrets.token_hex(48),
                  COUNTEREXAMPLE_GENERATION_WORKER_ENABLED='false', LEARNER_STATE_WORKER_ENABLED='false',
                  SEED_ON_STARTUP='false', KNOWLEDGE_AUTO_BOOTSTRAP='false')
from flask import request, jsonify
from werkzeug.serving import make_server
from werkzeug.security import generate_password_hash
if service == 'plex':
    # Nullable fields from A3 migrations 0027/0028/0031 in the sandbox only.
    if database.exists():
        with sqlite3.connect(database) as conn:
            cols = {row[1] for row in conn.execute('pragma table_info(resource_generation_tasks)')}
            for name, kind in [('context_snapshot', 'JSON'), ('context_hash','VARCHAR(64)'),
                               ('evidence_manifest','JSON'), ('class_id','INTEGER'),
                               ('retry_root_id','VARCHAR(64)'), ('request_body_hash','VARCHAR(64)')]:
                if cols and name not in cols:
                    conn.execute(f'ALTER TABLE resource_generation_tasks ADD COLUMN {name} {kind}')
            cols = {row[1] for row in conn.execute('pragma table_info(personalized_learning_resources)')}
            for name in ['deleted_at','expires_at','deletion_batch','purged_at']:
                if cols and name not in cols:
                    kind = 'VARCHAR(36)' if name=='deletion_batch' else 'DATETIME'
                    conn.execute(f'ALTER TABLE personalized_learning_resources ADD COLUMN {name} {kind}')
        conn.close()
        import sqlalchemy as sa
        from alembic.migration import MigrationContext
        from alembic.operations import Operations
        engine = sa.create_engine(os.environ['DATABASE_URL'])
        with engine.begin() as connection:
            inspector = sa.inspect(connection)
            if inspector.has_table('users') and any(c['name']=='email' and not c['nullable'] for c in inspector.get_columns('users')):
                # A3 migration 0039, allow local sign-up without an email address.
                with Operations(MigrationContext.configure(connection)).batch_alter_table('users') as batch:
                    batch.alter_column('email',existing_type=sa.String(100),nullable=True)
        engine.dispose()
    from app.config import DevelopmentConfig
    DevelopmentConfig.DEBUG = False
    DevelopmentConfig.STUDENT_MAINTENANCE_ENABLED = False
    DevelopmentConfig.SQLALCHEMY_DATABASE_URI = os.environ['DATABASE_URL']
    from app import create_app
    app = create_app()
    from flask_jwt_extended import get_jwt_identity, jwt_required
    from app.models import db
    from app.models.ebook import BookEvent
    from app.models.student_practice import PracticeAttempt
    from app.models.trial_question import TrialQuestion, TrialQuestionProgress

    @app.get('/_local/growth')
    @jwt_required()
    def growth():
        # Only the authenticated learner's own evidence. Imported legacy IDs
        # have no verified mapping to the active accounts.
        uid = int(get_jwt_identity())
        def stamp(value):
            return value.isoformat() + 'Z'
        events = BookEvent.query.filter_by(user_id=uid).filter(
            BookEvent.kind.in_(['complete', 'correct', 'incorrect'])
        ).order_by(BookEvent.id.desc()).limit(180)
        book = [dict(id='event-' + str(r.id), at=stamp(r.created_at), section=r.section,
                     kind=r.kind, target=r.target) for r in events]
        attempts = PracticeAttempt.query.filter_by(user_id=uid).order_by(
            PracticeAttempt.created_at.desc()).limit(90)
        plex = []
        for r in attempts:
            result = r.result if isinstance(r.result, dict) else {}
            plex.append(dict(id='practice-' + r.id, at=stamp(r.created_at), title=r.title,
                             kind='选择练习' if result.get('backend') == 'server_mcq' else '编程练习',
                             body=(r.code or '')[:2400], outcome=result.get('all_passed')))
        answers = db.session.query(TrialQuestionProgress, TrialQuestion).join(
            TrialQuestion, TrialQuestion.id == TrialQuestionProgress.question_id
        ).filter(TrialQuestionProgress.user_id == uid, TrialQuestionProgress.status == 'completed',
                 TrialQuestionProgress.answered_at.isnot(None)).order_by(
            TrialQuestionProgress.answered_at.desc()).limit(100)
        for r, q in answers:
            answer = r.submitted_code or r.selected_label or ''
            if not answer and r.selected_index is not None:
                answer = '选项 ' + chr(65 + r.selected_index) if 0 <= r.selected_index < 26 else ''
            plex.append(dict(id='trial-' + str(r.id), at=stamp(r.answered_at), title=q.stem[:150],
                             kind='编程试炼' if r.submitted_code else '试炼作答', body=answer[:2400],
                             outcome=r.code_passed if r.submitted_code else r.is_correct))
        return jsonify(owner=uid, book=book, plex=plex)
else:
    from config import Config
    Config.SQLALCHEMY_DATABASE_URI = 'sqlite:///' + database.as_posix()
    Config.JWT_SECRET_KEY = secrets.token_hex(48)
    Config.PUBLIC_DEPLOYMENT = False
    from app import app, db, _ensure_columns
    from models import User
    from flask_jwt_extended import create_access_token
    from tenancy import personal_tenant_for
    app.config.update(TESTING=True, PROPAGATE_EXCEPTIONS=False)
    with app.app_context():
        db.create_all()
        _ensure_columns()

    @app.post('/_local/identity')
    def issue_link():
        # This route is only available to the private gateway, never proxied to clients.
        body = request.get_json()
        if body.get('create'):
            user = User(account='pid_' + secrets.token_hex(10), name=body['name'][:64],
                        password_hash=generate_password_hash(secrets.token_urlsafe(48)),role='student')
            db.session.add(user)
            db.session.flush()
            personal_tenant_for(user)
            db.session.commit()
        else:
            user = db.session.get(User, body['id'])
            if not user or user.account_status != 'active' or user.account != body['account']:
                return jsonify(message='绑定账号已不可用'), 403
        token = create_access_token(identity=str(user.id), additional_claims={'av':user.auth_version})
        return jsonify(access_token=token, user=dict(id=user.id,account=user.account,name=user.name,role=user.role))

def private_worker(environ, respond):
    if environ.get('PATH_INFO','').startswith('/_local/') and environ.pop('HTTP_X_PID_INTERNAL','') != '1':
        respond('404 Not Found', [('Content-Type','text/plain')])
        return [b'Not found']
    if not secrets.compare_digest(environ.pop('HTTP_X_LOCAL_WORKER', ''), key):
        respond('403 Forbidden', [('Content-Type','text/plain')])
        return [b'Forbidden']
    return app(environ,respond)

server = make_server('127.0.0.1', 0, private_worker, threaded=True)
print('PID_READY='+str(server.server_port), flush=True)
threading.Thread(target=lambda: (sys.stdin.read(), server.shutdown()),daemon=True).start()
server.serve_forever()
