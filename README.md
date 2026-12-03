# 💬 App de Comentarios

Sistema cliente-servidor para publicar y listar comentarios en una conversación única bajo metodología **Spec-Driven Development (SDD)**.

Proyecto desarrollado a lo largo del trayecto **Arquitectos de Orquestación e Ingeniería IA** (Silicon Misiones).

---

## 🏛️ Arquitectura y Metodología

El proyecto evoluciona desde el sprint inicial de la Semana 1 hasta un sistema verificado con calidad e integridad en la Semana 11:

- **SDD (Spec-Driven Development):** Especificación canónica viva en [`specs/001-publicar-comentarios/`](specs/001-publicar-comentarios/):
  - `requirements.md`: Reglas de negocio (RN-001 a RN-010) y criterios de aceptación EARS (F-COM-001, F-COM-002, F-RES-001).
  - `design.md`: Decisiones técnicas de arquitectura (ADR D-01 a D-07) y matriz de trazabilidad.
- **Contexto Basal del Agente:** Reglas inmutables y límites de alcance definidos en [`AGENTS.md`](AGENTS.md).
- **Protocolo MCP (Model Context Protocol):** Conexión segura a base de datos de solo lectura para introspección de esquemas y detección de brechas.
- **Memoria y HITL (Human-in-the-Loop):** Gobernanza de memoria persistente con Engram (`topic_key` estable) subordinada estrictamente a la spec, con matriz de autonomía.
- **Pipeline de Calidad e Integridad (CI/CD):** Workflow en [`.github/workflows/ci.yml`](.github/workflows/ci.yml) con jobs de calidad (`quality`: lint PHP, validación de sintaxis), SAST (`semgrep`), escaneo de secretos (`gitleaks`) y compuertas de aprobación (*approval gates*) para entornos de staging y production.

---

## 🛠️ Stack Tecnológico

| Capa | Tecnología | Características |
|---|---|---|
| **Frontend** | HTML5 semántico + CSS nativo + JavaScript Vanilla | Consumo asíncrono con `fetch`, renderizado anidado y neutralización XSS estricta (`escapeHTML`). |
| **Backend** | PHP 8.3 (`api/comments.php`) | API REST con PDO, emulación de sentencias preparadas desactivada (anti-SQLi) y validación autoritativa en el servidor. |
| **Base de Datos** | MySQL (`sql/schema.sql`) | Dos tablas independientes (`comments` y `replies`) vinculadas con clave foránea `ON DELETE CASCADE` para garantizar estructuralmente un solo nivel. |
| **CI/CD** | GitHub Actions | Linters, Semgrep SAST, Gitleaks y approval gates para despliegue. |

---

## 🚀 Puesta en Marcha Local

### 1. Clonar el repositorio
```bash
git clone https://github.com/elias6720/app-comentarios.git
cd app-comentarios
```

### 2. Base de datos (MySQL)
Iniciar el servicio de MySQL (por ejemplo en XAMPP) y ejecutar el script DDL canónico:
```bash
mysql -u root -p < sql/schema.sql
```
*O importar el archivo `sql/schema.sql` desde phpMyAdmin.*

### 3. Configuración
Verificar los parámetros de conexión en `config.php` (por defecto conecta a `127.0.0.1` en la base `app_comentarios` con usuario `root`).

### 4. Ejecución
Servir el proyecto mediante Apache (en `htdocs/app-comentarios`) o con el servidor embebido de PHP:
```bash
php -S localhost:8000
```
Abrir `http://localhost:8000/index.html` en el navegador.

---

## 📂 Estructura del Repositorio

```text
app-comentarios/
├── .github/workflows/ci.yml            # Pipeline de calidad, Semgrep y approval gates
├── api/
│   └── comments.php                   # Endpoints GET (conversación) y POST (comentarios/respuestas)
├── css/
│   └── style.css                      # Variables de diseño y estilos de tarjetas y respuestas
├── js/
│   └── app.js                         # Renderizado asíncrono del DOM y neutralización XSS
├── specs/001-publicar-comentarios/
│   ├── requirements.md                # Requisitos funcionales y reglas de negocio
│   └── design.md                      # ADRs, arquitectura de módulos y trazabilidad
├── sql/
│   └── schema.sql                     # DDL canónico de tablas comments y replies
├── AGENTS.md                          # Reglas soberanas, protocolo de memoria y HITL
├── config.php                         # Conexión centralizada PDO
├── index.html                         # Marcado semántico y estructura de conversación
├── registro_semana5.md                # Evidencia de Plan Mode y andamiaje inicial
├── registro_bucle_semana6.md          # Bitácora del Bucle del Agente (Plan-Act-Eval-Adj)
├── plan_conexion_mcp_semana7.md       # Mapeo spec ↔ esquema e introspección MCP
├── semana8_skills_registry.md         # Catálogo de Agent Skills modulares
├── semana9_plan_orquestacion.md       # Orquestador-Worker y Git Worktrees
├── semana10_memoria_hitl.md           # Gobernanza de memoria persistente y Matriz de Autonomía
└── semana11_taller_pipeline.md        # Diseño de Quality Gates y auditoría de seguridad
```

---

## 👤 Autor

**Elias A. Gonzalez**  
*Trayecto de Arquitectos de Orquestación e Ingeniería IA — Silicon Misiones (2026)*
