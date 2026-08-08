# JWT generation & password hashing
import logging
from datetime import datetime, timedelta, timezone
from typing import Optional, Dict, Any
from fastapi import HTTPException, status, Depends
from fastapi.security import OAuth2PasswordBearer
from passlib.context import CryptContext
import jwt
from slowapi import Limiter
from slowapi.util import get_remote_address

from core.config import settings
from modules.auth import schemas as auth_schemas

logger = logging.getLogger("nexdb.core.security")

# 1. Configuration du hachage des mots de passe (Bcrypt de force 12 par défaut via Passlib)
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# 2. Configuration du porteur OAuth2 (OAuth2PasswordBearer) pour extraire automatiquement le token des entêtes HTTP
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login", auto_error=False)


# ==============================================================================
# 🛡️ 1. Initialisation Centralisée du Rate Limiting (SlowAPI + Redis Bridge)
# ==============================================================================
# Partage l'état de limitation des requêtes sur la base Redis n°1 pour l'ensemble des workers Docker
_redis_auth_segment = f":{settings.REDIS_PASSWORD}@" if settings.REDIS_PASSWORD else ""

limiter = Limiter(
    key_func=get_remote_address,
    storage_uri=f"redis://{_redis_auth_segment}{settings.REDIS_HOST}:{settings.REDIS_PORT}/1",
    enabled=settings.ENV != "testing"
)


# ==============================================================================
# 🔐 2. Cryptographie des Mots de Passe (Bcrypt Utilities)
# ==============================================================================
def hash_password(password: str) -> str:
    """Génère un sel et un hash Bcrypt sécurisé à partir d'une chaîne en clair."""
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Valide un mot de passe en clair par rapport à son empreinte cryptographique en base."""
    return pwd_context.verify(plain_password, hashed_password)


# ==============================================================================
# 🎟️ 3. Gestion des Jetons Cryptographiques (JWT Architecture)
# ==============================================================================
def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """
    Construit un jeton JSON Web Token (JWT) signé avec l'algorithme HS256.
    Impose systématiquement des repères de temps conscients du fuseau horaire (UTC).
    """
    to_encode = data.copy()
    
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    
    # Injection de la revendication d'expiration standardisée (exp)
    to_encode.update({"exp": int(expire.timestamp())})
    
    # Encodage cryptographique signé
    encoded_jwt = jwt.encode(to_encode, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)
    return encoded_jwt


# ==============================================================================
# ⛓️ 4. Dépendances de Sécurité FastAPI (Authentication Guards)
# ==============================================================================
async def get_current_user_id(token: str = Depends(oauth2_scheme)) -> int:
    """
    Dépendance FastAPI interceptant le jeton JWT Bearer dans les requêtes entrantes.
    Décode, vérifie l'intégrité de la signature et extrait l'ID de l'utilisateur.
    Lève une exception 401 unifiée en cas de jeton invalide ou expiré.
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Session d'authentification invalide, manquante ou expirée.",
        headers={"WWW-Authenticate": "Bearer"},
    )

    if not token:
        raise credentials_exception

    try:
        # Décodage et vérification stricte de la signature par rapport à la clé secrète système
        payload = jwt.decode(token, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
        
        # Extraction de la revendication 'sub' (Subject) contenant l'ID utilisateur unique
        userid_str: Optional[str] = payload.get("sub")
        
        if userid_str is None:
            raise credentials_exception
            
        return int(userid_str)

    except (jwt.PyJWTError, ValueError) as error:
        logger.warning(f"Tentative d'accès avec un jeton JWT corrompu ou expiré : {str(error)}")
        raise credentials_exception
