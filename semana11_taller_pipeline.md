# Semana 11 · Taller de Pipeline de Calidad

**Trayecto:** Arquitectos de Orquestación e Ingeniería IA  
**Estudiante:** ELIAS AGUSTIN GONZALEZ  
**Repositorio:** elias6720/app-comentarios  
**Rama principal:** main  
**Fecha:** 3/12/2026

> Lo importante se impone con mecanismos, no con pedidos en el chat.

## 1. Datos del proyecto

- **Alumno:** ELIAS AGUSTIN GONZALEZ
- **Repositorio:** elias6720/app-comentarios
- **Rama principal:** main
- **Stack:** php
- **Visibilidad:** público
- **Base de datos:** MySQL

## 2. Mapa de riesgos

| Riesgo | Dónde en la app | Control que lo detecta | Severidad |
|---|---|---|---|
| Inyección SQL | POST /comments (guardar el texto) | SAST (CodeQL / Semgrep) | Alta |
| XSS (Cross-Site Scripting) | Render de comentarios en el front | SAST (CodeQL / Semgrep) | Alta |
| Control de acceso roto (IDOR) | DELETE /comments/:id | Test automatizado del spec | Alta |
| Secreto expuesto en el código | Configuración de conexión a la base | Escaneo de secretos | Alta |
| Paquete inventado por el agente | package.json / requirements.txt | Auditoría de dependencias | Media |

## 3. Gates automáticos y workflow

- [x] Lint
- [x] Tests automáticos
- [x] Build
- [x] Cobertura del spec (SDD)
- [x] SAST
- [x] Auditoría de dependencias
- [x] Escaneo de secretos
- [x] Dependency review en PR
- [x] Auditoría semanal programada

**Jobs del pipeline:** quality, semgrep, dependencies, secrets

**Archivo `.github/workflows/ci.yml`:**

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
    # aquí se pausa y espera a: staging
    steps:
      - run: echo "Desplegar a staging"
  deploy-production:
    needs: deploy-staging
    runs-on: ubuntu-latest
    environment: production
    # aquí se pausa y espera a: production
    steps:
      - run: echo "Desplegar a production"
```

## 4. Approval gates y matriz de aprobación

**Environments**

| Environment | Revisores | Wait timer | Ramas | Sin auto-aprobación |
|---|---|---|---|---|
| staging | staging | 0 min | main | no |
| production | production | 5 min | main | sí |

**Protección de la rama principal**

- [x] Exigir Pull Request
- [x] Exigir status checks en verde (quality, semgrep, dependencies, secrets)
- [x] Exigir al menos una aprobación
- [ ] Exigir revisión de CODEOWNERS
- [x] Bloquear force-push y borrado
- [ ] Exigir rama actualizada

**Matriz de aprobación**

| Tipo de cambio | Riesgo | Quién aprueba | Evidencia requerida |
|---|---|---|---|
| Texto o estilo de la interfaz | Bajo | Nadie si los gates están en verde | Checks verdes |
| Nuevo endpoint (responder comentario) | Medio | Una persona revisa el PR | Checks verdes + REQ citado en tests |
| Nueva dependencia | Medio | Revisión manual del paquete | Dependency review + lockfile |
| Migración de la base de datos | Alto | Aprobación humana (environment) | Copia de seguridad verificada + prueba en staging |

## 5. Auditoría de código generado por un agente

Aciertos exactos: **6** de 6 | Categoría equivocada: 0 | Omitidas: 0 | Falsos positivos: 0

**Mis hallazgos**

| Línea | Tipo | Mi corrección |
|---|---|---|
| 2 | Dependencia no verificada | Verificar paquete en npm o quitarlo si no se usa. |
| 4 | Secreto expuesto | Mover a variable de entorno y rotar la clave. |
| 10 | Inyección SQL | Usar consultas parametrizadas con placeholders. |
| 12 | Inyección en logs | No loguear texto crudo; usar identificadores y logs JSON. |
| 13 | XSS | Escapar la salida HTML o responder JSON. |
| 21 | Control de acceso roto | Comprobar autoría en la base y devolver 403 si es ajeno. |

**Hallazgos esperados**

| Línea | Tipo | Por qué es vulnerable | Corrección |
|---|---|---|---|
| 2 | Dependencia no verificada | Nombre plausible pero sin verificar: puede no existir o haber sido registrado por un atacante (slopsquatting). Además ni siquiera se usa. | Verificar el paquete en el registro (autor, descargas, repositorio) o usar una librería establecida; si no se necesita, quitarlo. |
| 4 | Secreto expuesto | Una clave escrita en el código termina en el historial de Git, aunque después se borre. | Leerla de una variable de entorno o de los secrets de GitHub, y rotar la clave si llegó a subirse. |
| 10 | Inyección SQL | La consulta se arma concatenando datos del usuario: un comentario con comillas puede alterar la consulta. | Consulta parametrizada: db.query("INSERT ... VALUES (?, ?)", [postId, text]) y validar el tipo de postId. |
| 12 | Inyección en logs | Texto del usuario escrito tal cual en el log: con saltos de línea puede falsificar entradas. | No registrar el texto crudo; registrar identificadores o neutralizar saltos de línea y usar logs estructurados. |
| 13 | XSS | El comentario se devuelve como HTML sin escapar: un <script> se ejecuta en el navegador de otras personas. | Escapar la salida o responder JSON y mostrarlo con textContent en el front. |
| 21 | Control de acceso roto | La consulta está bien parametrizada, pero no verifica que el comentario pertenezca a quien lo pide: cualquiera borra comentarios ajenos (IDOR). | Comprobar la autoría (WHERE id = ? AND user_id = ?) y responder 403 si no coincide; cubrirlo con un test del requisito. |

## 6. Reflexión

**1. Gate que hubiera detenido el sprint de vibe coding de la Semana 1**

El gate automático de Pruebas del Spec (SDD) junto con el Linter de sintaxis. En la Semana 1 el agente generó código que parecía funcionar visualmente pero carecía de validación en el servidor y permitía anidamientos arbitrarios. Un gate obligatorio que ejecutara tests contra el criterio EARS de un solo nivel (RN-004) y la validación estricta de 3 a 500 caracteres (RN-001) hubiera rebotado el Pull Request en menos de 2 minutos, impidiendo que el código defectuoso se mezclara en la rama principal.

**2. Decisión que no delegaría a un gate automático y evidencia para quien decide**

Nunca delegaría la autorización de una migración DDL sobre la base de datos de producción ni la publicación de cambios irreversibles. A la persona que decide le presentaría como evidencia: el diff exacto del script .sql, el reporte de ejecución limpia en el entorno de staging, el respaldo verificado de la base de datos previa a la migración y la estimación de filas afectadas.

**3. Evidencia para la defensa de la Semana 12**

Para la defensa de la Semana 12 voy a presentar la trazabilidad completa del ciclo SDD: un Pull Request con el commit de la feature vinculado a su ID de requerimiento, la ejecución exitosa de los jobs de calidad (quality) y seguridad (semgrep, dependencies, secrets) con todos los checks en verde en GitHub Actions, la evidencia de un fallo controlado que bloquea el merge y la pausa del job deploy-production esperando la aprobación del revisor en el environment protegido.

### Evidencia de los pasos

- [x] Datos del proyecto
- [x] Mapa de riesgos de la App de Comentarios
- [x] Gates automáticos y workflow
- [x] Approval gates y matriz de aprobación
- [x] Auditoría de código generado por un agente
- [x] Reflexión, resumen y descarga

Archivo descargado desde la actividad: sí

---

Generado el 3/12/2026, 07:58:34