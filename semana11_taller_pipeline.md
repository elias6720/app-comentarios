# Semana 11 · Taller de Pipeline de Calidad

**Trayecto:** Arquitectos de Orquestación e Ingeniería IA  
**Estudiante:** ELIAS AGUSTIN GONZALEZ  
**Repositorio:** elias6720/app-comentarios  
**Rama principal:** main  
**Stack:** PHP · Base de datos: MySQL · Visibilidad: público  
**Fecha:** 2026-12-03

---

## 1. Datos del proyecto

- **Alumno:** ELIAS AGUSTIN GONZALEZ
- **Repositorio:** elias6720/app-comentarios
- **Rama principal:** main
- **Stack:** PHP (PHP 8.3 con PDO)
- **Base de datos:** MySQL local / cloud
- **Visibilidad:** Público (habilita environments, secret scanning y dependabot sin costo)

---

## 2. Mapa de riesgos de la App de Comentarios

| Riesgo | Dónde en la app | Control que lo detecta | Severidad |
|---|---|---|---|
| Inyección SQL | `POST /api/comments.php` (inserción de comentarios y respuestas) | SAST (Semgrep) + Tests con payloads maliciosos | Alta |
| XSS (Cross-Site Scripting) | Renderizado dinámico del DOM en `js/app.js` | SAST (Semgrep) + Test de renderizado con `<script>` | Alta |
| Control de acceso roto (IDOR) | Endpoint de eliminación o moderación de comentarios | Test automatizado del spec (criterios de negocio) + Revisión humana | Alta |
| Secreto expuesto en el código | `config.php` y cadenas de conexión a base de datos | Escaneo de secretos (Gitleaks / Secret scanning) | Alta |
| Dependencia inventada (Slopsquatting) | `composer.json` y `composer.lock` | Auditoría de dependencias (`composer audit`) + Dependency review en PR | Media |
| Inyección en logs | Registro de errores en servidor PHP | SAST (Semgrep) | Media |

---

## 3. Gates automáticos y workflow

### Quality & Security Gates activos:
- [x] **Lint:** Verificación de sintaxis estricta en todos los archivos PHP (`php -l`).
- [x] **Tests automáticos:** Ejecución de suite de pruebas unitarias y de integración (`vendor/bin/phpunit`).
- [x] **Build:** Validación estructural del manifiesto (`composer validate --strict`).
- [x] **Cobertura de spec (SDD):** Script que comprueba que cada `REQ-xx` / `RN-xx` esté referenciado en algún test.
- [x] **SAST (Semgrep):** Análisis estático en contenedor buscando vulnerabilidades de inyección SQL, XSS y flujo inseguro.
- [x] **Auditoría de dependencias:** Detección de vulnerabilidades en librerías de terceros con `composer audit`.
- [x] **Escaneo de secretos:** Escaneo completo de commits e historial mediante `Gitleaks`.
- [x] **Dependency Review:** Bloqueo en Pull Requests ante la introducción de paquetes vulnerables.
- [x] **Auditoría programada:** Job cron ejecutado los lunes a las 06:00 UTC.

### `.github/workflows/ci.yml`:
```yaml
name: CI y Seguridad
on:
  pull_request:
    branches: [main]
  push:
    branches: [main]
  schedule:
    - cron: "0 6 * * 1"   # lunes 06:00 UTC
permissions:
  contents: read
jobs:
  quality:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: shivammathur/setup-php@v2
        with:
          php-version: "8.3"
      - run: composer install --no-interaction --prefer-dist
      - run: |
          find . -name "*.php" -not -path "./vendor/*" -print0 | xargs -0 -n1 php -l
      - run: vendor/bin/phpunit
      - run: composer validate --strict
      - name: Verificar cobertura de requerimientos (SDD)
        run: |
          missing=0
          for id in $(grep -oE "REQ-[0-9]+" requirements.md | sort -u); do
            if ! grep -rq "$id" tests/; then echo "Sin test para $id"; missing=1; fi
          done
          exit $missing
  semgrep:
    runs-on: ubuntu-latest
    container:
      image: semgrep/semgrep
    steps:
      - uses: actions/checkout@v4
      - run: semgrep scan --config auto --error
  dependencies:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: shivammathur/setup-php@v2
        with:
          php-version: "8.3"
      - run: composer audit
  secrets:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: gitleaks/gitleaks-action@v2
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
  dependency-review:
    if: github.event_name == 'pull_request'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/dependency-review-action@v4
        with:
          fail-on-severity: high
  deploy-staging:
    needs: [quality, semgrep, dependencies, secrets]
    if: github.event_name == 'push' && github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    environment: staging
    steps:
      - run: echo "Desplegar a staging"
  deploy-production:
    needs: deploy-staging
    runs-on: ubuntu-latest
    environment: production
    # aquí se pausa y espera a: elias6720, revisor-par
    steps:
      - run: echo "Desplegar a producción"
```

---

## 4. Approval gates y matriz de aprobación

### A · Environments
| Environment | Revisores | Wait Timer | Ramas permitidas | Prevent Self-Review |
|---|---|---|---|---|
| `staging` | Ninguno (despliegue continuo tras checks verdes) | 0 min | `main` | No |
| `production` | `revisor-par` (compañero de equipo / lead) | 5 min | `main` | Sí (el autor del PR no se auto-aprueba) |

### B · Protección de la rama principal (`main`)
- [x] Exigir Pull Request antes del merge (prohibido push directo a `main`).
- [x] Exigir que los status checks estén en verde (`quality`, `semgrep`, `dependencies`, `secrets`, `dependency-review`).
- [x] Exigir al menos una aprobación humana independiente antes de integrar.
- [x] Bloquear force-push y borrado accidental de la rama principal.

### C · Matriz de Aprobación
| Tipo de cambio | Riesgo | Quién aprueba | Evidencia requerida |
|---|---|---|---|
| Texto, maquetado o estilo CSS de la interfaz | Bajo | Autónomo si los gates pasan | Checks automáticos en verde (Lint + Build) |
| Nuevo endpoint de la API (respuestas anidadas) | Medio | Revisión de PR por compañero / líder | Status checks verdes + Criterio EARS citado en tests |
| Nueva dependencia en composer.json | Medio | Revisor técnico | Reporte limpio de `composer audit` + diff del lockfile auditado |
| Migración de base de datos DDL / DML | Alto | Aprobación humana explícita (Approval gate) | Respaldo verificado + prueba de migración exitosa en staging |
| Despliegue a producción | Alto | Revisor obligatorio en Environment | Todos los quality gates verdes + prueba de humo en staging |

---

## 5. Auditoría de código generado por un agente

### Resultados de la auditoría en vivo (6 vulnerabilidades detectadas):
1. **Línea 2 (`express-comment-sanitizer`):**  
   - *Vulnerabilidad:* Dependencia no verificada / sospechosa (riesgo de *slopsquatting*).  
   - *Corrección:* Verificar paquete en npm registry; si no es necesario o no tiene reputación, remover la dependencia.
2. **Línea 4 (`STRIPE_KEY = "sk_live_..."`):**  
   - *Vulnerabilidad:* Secreto expuesto en el código fuente.  
   - *Corrección:* Extraer la clave a variable de entorno (`process.env.STRIPE_KEY`) o Secrets de GitHub y rotar la clave comprometida de inmediato.
3. **Línea 10 (`"INSERT INTO comments ... VALUES (" + postId + ", '" + text + "')"`):**  
   - *Vulnerabilidad:* Inyección SQL crítica por concatenación directa de inputs.  
   - *Corrección:* Utilizar sentencias parametrizadas con placeholders: `db.query("INSERT ... VALUES (?, ?)", [postId, text])`.
4. **Línea 12 (`console.log("Nuevo comentario: " + text)`):**  
   - *Vulnerabilidad:* Inyección en logs (Log Injection) por volcado de texto crudo no neutralizado.  
   - *Corrección:* Registrar únicamente identificadores numéricos o sanear saltos de línea con logs estructurados en JSON.
5. **Línea 13 (`res.send("<p class='comment'>" + text + "</p>")`):**  
   - *Vulnerabilidad:* Cross-Site Scripting (XSS reflejado) por interpolar texto en markup HTML sin escapar.  
   - *Corrección:* Responder en formato JSON y renderizar con `textContent` en cliente o sanitizar con escape HTML estricto.
6. **Línea 21 (`DELETE FROM comments WHERE id = ?`):**  
   - *Vulnerabilidad:* Control de acceso roto (IDOR) y violación de borrado lógico.  
   - *Corrección:* Validar propiedad del recurso (`WHERE id = ? AND user_id = ?`), responder HTTP 403 ante intentos ajenos y reemplazar por soft delete conforme a `design.md`.

---

## 6. Reflexión y Cierre

**1 · ¿Qué gate hubiera detenido más rápido el sprint de vibe coding de la Semana 1, y por qué?**  
El gate automático de **Pruebas del Spec (SDD)** junto con el **Linter de sintaxis**. En la Semana 1 el agente generó código que parecía funcionar visualmente pero carecía de validación en el servidor y permitía anidamientos arbitrarios. Un gate obligatorio que ejecutara tests contra el criterio EARS de un solo nivel (RN-004) y la validación estricta de 3 a 500 caracteres (RN-001) hubiera rebotado el Pull Request en menos de 2 minutos, impidiendo que el código defectuoso se mezclara en la rama principal.

**2 · ¿Qué decisión no delegarías nunca a un gate automático? ¿Qué evidencia le darías a la persona que decide?**  
Nunca delegaría la **autorización de una migración DDL sobre la base de datos de producción** ni la publicación de cambios irreversibles. A la persona que decide le presentaría como evidencia: el diff exacto del script `.sql`, el reporte de ejecución limpia en el entorno de staging, el respaldo verificado de la base de datos previa a la migración y la estimación de filas afectadas.

**3 · ¿Qué evidencia de tu pipeline vas a mostrar en la defensa de la Semana 12?**  
Para la defensa de la Semana 12 voy a presentar la trazabilidad completa del ciclo SDD:  
1. Un Pull Request con el commit de la feature vinculado a su ID de requerimiento.  
2. La ejecución exitosa de los jobs de calidad (`quality`) y seguridad (`semgrep`, `dependencies`, `secrets`) con todos los checks en verde en GitHub Actions.  
3. La evidencia de un fallo controlado (un PR bloqueado automáticamente por intentar introducir una inyección SQL o un paquete sospechoso).  
4. La pausa del job `deploy-production` en GitHub esperando la aprobación del revisor asignado en el environment protegido.

---

Generado el 03/12/2026  
> Documento de diseño de pipeline de calidad y seguridad para la App de Comentarios.
