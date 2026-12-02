# BIONODO – Frontend

Interfaz web de **BIONODO**, una plataforma que conecta las plantas del campus de la Universidad de Cundinamarca, sede Fusagasugá, con fichas digitales a las que se accede escaneando un código QR instalado junto a cada planta.

Proyecto de opción de grado de Ingeniería de Sistemas y Computación, presentado en el FLISOL y orientado al semillero de investigación de Zootecnia.

Backend: [BIONODO](https://github.com/Jmau09/BIONODO)

## Tecnologías

HTML5, CSS3 y JavaScript, sin frameworks ni proceso de compilación.

## Estructura

| Carpeta | Contenido |
|---|---|
| `index.html` | Portal público |
| `login/`, `registro/` | Inicio de sesión y registro |
| `nodo/` | Ficha de la planta que se abre al escanear el QR |
| `dashboard-usuario/` | Progreso, insignias y perfil del usuario |
| `dashboard-admin/` | Administración de plantas, nodos (con generación de QR), insignias y usuarios |
| `assets/` | Imágenes, mapa del campus y configuración |

## Configuración

Las URL del frontend y de los microservicios están en `assets/runtime-config.js`. Sin esa configuración, la aplicación usa los servicios locales (`localhost:8080`, `8081` y `8082`).

## Ejecución local

Basta con servir la carpeta con cualquier servidor estático, por ejemplo:

```
python -m http.server 5500
```

## Despliegue

Publicado como sitio estático en Render: https://bionodo-front.onrender.com

## Licencia

Software libre bajo la [GNU General Public License v3.0](LICENSE). Puedes usar, estudiar, modificar y redistribuir este código; las versiones modificadas que se distribuyan deben publicarse bajo la misma licencia.

Copyright (C) 2026 Juan Mauricio Bautista Ricardo
