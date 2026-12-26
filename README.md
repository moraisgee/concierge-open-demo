# Concierge Open Demo

Um concierge de viagem de código aberto com um cenário completamente fictício. Em Vila Nuvem, você pode filtrar experiências, montar um roteiro de três dias, calcular um orçamento, completar um checklist e experimentar um guia por perguntas pré-definidas.

## Experimente localmente

Na pasta do projeto, com Python 3:

    python3 -m http.server 8000 --bind 127.0.0.1

Abra http://127.0.0.1:8000 no navegador. O app é HTML, CSS e JavaScript nativos, sem build, dependências em tempo de execução, cadastro ou serviços externos. Precisa ser servido por HTTP; abrir o arquivo diretamente pode bloquear a importação dos módulos.

### Cenário e limites

- Vila Nuvem, seus estabelecimentos, preços e tempos foram inventados. Não são destinos, ofertas ou reservas reais.
- O roteiro inicial já vem preenchido com três experiências. As escolhas são locais ao navegador e podem ser apagadas em **Restaurar demonstração**.
- O orçamento é para uma pessoa e usa centavos inteiros. Não calcula deslocamentos nem faz pagamentos.
- O concierge é um mecanismo de respostas determinísticas para as perguntas disponíveis, não um chatbot de IA em produção.
- Ainda não há integrações de mapas, geolocalização, credenciais, servidor de dados ou telemetria.

## Testes

Com Node.js 20 ou mais recente:

    node --test tests/model.test.mjs

O teste cobre pureza do estado, validação da persistência, filtros, roteiro, controle de gastos e respostas do guia. Consulte [CONTRIBUTING.md](CONTRIBUTING.md) para alterações e [PRIVACY.md](PRIVACY.md) para o desenho de privacidade.

## Estrutura

- index.html / style.css: interface responsiva.
- app.js: UI e persistência local.
- model.mjs: catálogo fictício, regras de domínio e respostas locais.
- tests/model.test.mjs: testes do domínio.

Licença MIT. Veja [LICENSE](LICENSE).
