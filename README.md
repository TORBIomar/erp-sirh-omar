# ERP · SIRH — Système d'Information des Ressources Humaines

Application web full-stack de gestion des ressources humaines et de la paie, conçue selon une architecture modulaire **Spring Boot 3 / React TypeScript / PostgreSQL** et conteneurisée avec **Docker Compose**.

---

## 1. Schéma d'Architecture

```text
                                 NAVIGATEUR CLIENT
                       http://localhost  |  http://localhost:8080

                 |                                               |
             HTTP :80                                        HTTP :8080
                 v                                               v
+---------------------------------+             +---------------------------------+
|      erp-sirh-frontend          |             |       erp-sirh-backend          |
|  Nginx 1.27 Alpine (React SPA)  | -- /api --> |  Spring Boot 3.4 / Java 21 JRE  |
|                                 |             |  - Spring Security + JWT        |
|                                 |             |  - Migrations Flyway            |
|                                 |             |  - Calcul Paie (CNSS/AMO/IR)    |
|                                 |             |  - Export PDF (OpenPDF)         |
|                                 |             |  - SpringDoc / Swagger UI       |
+---------------------------------+             +----------------+----------------+
                                                                 | JDBC :5432
                                                                 v
                                                +---------------------------------+
                                                |       erp-sirh-postgres         |
                                                |      PostgreSQL 16 Alpine       |
                                                |  Volume: erp-sirh_postgres_data |
                                                +---------------------------------+
```

---

## 2. Fonctionnalités Métier

- **Organisation & Référentiel** : gestion des départements, des postes et des fourchettes salariales.
- **Dossiers Collaborateurs & Contrats** : fiches employés (`EMP-XXX`), numéro CNSS, RIB, gestion des contrats (CDI, CDD, STAGE, FREELANCE) avec désactivation automatique des contrats précédents.
- **Temps & Absences** : pointage quotidien (`PRESENT`, `REMOTE`, `ABSENT`, `LEAVE`) avec calcul des heures travaillées et validation des congés à deux niveaux (Manager N+1 → Direction RH).
- **Paie & Export PDF** : calcul automatique du salaire brut vers le net selon les règles marocaines (CNSS, AMO, Impôt sur le Revenu), suivi des statuts (`DRAFT` → `VALIDATED` → `PAID`) et téléchargement du bulletin en PDF A4.
- **Recrutement, Formations & Évaluations** : offres d'emploi, candidatures, catalogue de formations et évaluations annuelles.
- **Administration & Sécurité** : création des comptes utilisateurs et attribution des rôles RBAC depuis l'interface d'administration.

---

## 3. Rôles & Habilitations (RBAC)

| Rôle | Périmètre |
|------|-----------|
| `ROLE_ADMIN` | Accès complet, création des comptes utilisateurs et administration système |
| `ROLE_HR_DIRECTOR` | Supervision globale RH, validation finale des congés, paie, reporting et gestion des accès |
| `ROLE_HR_MANAGER` | Gestion des départements, postes, employés, contrats, recrutement et formations |
| `ROLE_PAYROLL_MANAGER` | Génération, calcul, validation et paiement des bulletins de paie |
| `ROLE_MANAGER` | Validation N+1 des demandes de congés et évaluations d'équipe |
| `ROLE_EMPLOYEE` | Espace self-service : pointage, demandes de congés, consultation et export PDF de ses bulletins |

### Rôles personnalisés

L'administrateur peut créer des rôles personnalisés (ex. `ROLE_AUDITOR`) depuis la page *Utilisateurs*. Un rôle personnalisé **hérite des permissions** d'un ou plusieurs rôles système choisis à sa création : un utilisateur qui le porte obtient exactement les accès de ces rôles, plus le code du rôle lui-même (utilisable dans de futures règles `@PreAuthorize("hasRole('AUDITOR')")`).

Limites actuelles : un rôle personnalisé ne peut pas définir de permissions plus fines que celles des rôles système (pas de droit par écran ou par action), et ses permissions ne sont pas modifiables après création. Les rôles personnalisés créés avant cette version n'héritent de rien et ne donnent donc aucun accès supplémentaire.

---

## 4. Installation & Commandes Docker

### Prérequis

- Docker Desktop démarré (moteur Linux / WSL2 actif).
- Ports `80`, `8080` et `5432` disponibles.

### Démarrer l'application (sans lancer Maven ou Vite en local)

```bash
git clone https://github.com/The-Mezz/erp-sirh.git
cd erp-sirh
docker compose up -d --build
```

### Configuration & secrets (`.env`)

Aucun secret n'est codé en dur. Avant un déploiement, copiez le modèle et renseignez les valeurs :

```bash
cp .env.example .env
# puis éditez .env (JWT_SECRET, ADMIN_PASSWORD, DB_PASSWORD...)
```

| Variable | Rôle | Si absente |
|----------|------|-----------|
| `JWT_SECRET` | Clé de signature des jetons (≥ 32 caractères, ex. `openssl rand -base64 48`) | Clé aléatoire à chaque démarrage : les sessions sont perdues au redémarrage |
| `JWT_EXPIRATION` | Durée de validité des jetons (ms) | 24 h |
| `ADMIN_EMAIL` | Compte administrateur créé au premier démarrage | `admin@erp-sirh.ma` |
| `ADMIN_PASSWORD` | Mot de passe de ce compte (≥ 8 caractères) | Mot de passe aléatoire affiché **une seule fois** dans les logs : `docker compose logs backend \| grep "mot de passe"` |
| `CORS_ALLOWED_ORIGINS` | Origines autorisées à appeler l'API directement, séparées par des virgules (`*` refusé) | `http://localhost:5173,http://localhost:3000` |
| `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Base PostgreSQL | `erp_sirh` / `postgres` / `postgres` |

Le compte administrateur n'est créé que s'il n'existe pas : changer `ADMIN_PASSWORD` après le premier démarrage ne modifie pas un compte existant. L'interface servie par Nginx appelle l'API via `/api` (même origine), donc `CORS_ALLOWED_ORIGINS` ne concerne que le développement (Vite) ou un front hébergé sur un autre domaine.

### URLs d'accès

- Application Web (Nginx) : http://localhost
- API REST & Swagger UI : http://localhost:8080/swagger-ui.html

### Commandes Docker courantes

```bash
# État des conteneurs
docker compose ps

# Logs du backend en temps réel
docker compose logs -f backend

# Arrêter la stack (données PostgreSQL conservées)
docker compose down

# Redémarrer la stack sans rebuild
docker compose up -d

# Réinitialiser la base de données (supprime le volume)
docker compose down -v
```