# ⭐ Star Wars Explorer  
**Django + Django REST Framework + Kong + Docker + Cloud Shell + SWAPI**

---

## 🚀 Visão Geral

O **Star Wars Explorer** é uma aplicação web completa que:

- Consome dados da **SWAPI (Star Wars API)**
- Expõe uma API própria construída com **Django + Django REST Framework (DRF)**
- Utiliza **Kong API Gateway** como camada intermediária de roteamento e controle  
- Executa em **Docker e Google Cloud Shell**
- Possui um **frontend interativo** com:
  - Busca por nome, ID ou `categoria/id`
  - Cards com imagens automáticas por ID  
  - Modal para detalhes em JSON  
  - Paginação (Anterior / Próximo)  
  - Opção de **expandir links** (`homeworld`, `films`, etc.)

---

## 🏗️ Arquitetura

Frontend (HTML + CSS + JS)
|
| http://localhost:9000/api/
...
v
Kong API Gateway (porta 9000 - Docker)
|
| proxy interno Docker
v
Django + DRF (porta 8000 - Docker)
|
| requests
v
SWAPI (https://swapi.dev/api/
)


### Fluxo de requisições

1. O navegador faz requisição para **Kong** (`http://localhost:9000/api/...`)
2. Kong roteia para o serviço Django (`http://django:8000`)
3. Django consulta a SWAPI, processa e retorna ao cliente
4. O frontend renderiza os dados em cards com imagens

---

## 🛠️ Tecnologias Utilizadas

| Camada | Tecnologia |
|--------|------------|
| Backend | Python + Django + DRF |
| API Gateway | Kong (modo DB-less) |
| Containerização | Docker + Docker Compose |
| Ambiente | Google Cloud Shell |
| Frontend | HTML + CSS + JavaScript (vanilla) |
| API Externa | SWAPI |
| Imagens | Star Wars Visual Guide |

Caso a imagem não exista, exibimos um emoji de fallback, como:

🧑‍🚀 (personagens)

🚀 (naves)

🪐 (planetas)

