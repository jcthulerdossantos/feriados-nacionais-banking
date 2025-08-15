# 🗓️ Feriados Bancários Nacionais Oficiais

Sistema completo para consulta de feriados nacionais bancários oficiais da ANBIMA (Associação Brasileira das Entidades dos Mercados Financeiro e de Capitais).

## ✨ Funcionalidades

### 🔍 Verificador de Data
- **Verificação em tempo real** se uma data específica é feriado nacional bancário
- **Formato de entrada**: DD/MM/AAAA (ex: 25/12/2027)
- **Resposta clara**: "É feriado" ou "NÃO é feriado" com nome do feriado
- **Validação robusta** de formato e valores de data

### 📊 Tabela de Feriados Reativa
- **Lista completa** de todos os feriados nacionais bancários do ano
- **Atualização automática** baseada na data verificada pelo usuário
- **13 feriados oficiais** incluindo:
  - Confraternização Universal (01/01)
  - Carnaval (segunda e terça)
  - Paixão de Cristo
  - Tiradentes (21/04)
  - Dia do Trabalho (01/05)
  - Corpus Christi
  - Independência do Brasil (07/09)
  - Nossa Senhora Aparecida (12/10)
  - Finados (02/11)
  - Proclamação da República (15/11)
  - Dia Nacional de Zumbi e da Consciência Negra (20/11)
  - Natal (25/12)

### 🔄 Sincronização Automática
- **Estado reativo** entre verificador de data e tabela
- **Detecção automática** do ano da data pesquisada
- **Atualização instantânea** da tabela sem intervenção manual

## 🏗️ Arquitetura Técnica

### Backend (MCP Server)
- **Cloudflare Workers** com runtime Deco
- **Model Context Protocol (MCP)** para integração com AI agents
- **Tools especializadas**:
  - `IS_BANK_HOLIDAY`: Verifica se uma data é feriado
  - `GET_ALL_HOLIDAYS_FOR_YEAR`: Retorna todos os feriados de um ano
  - `BANK_HOLIDAY_DATE`: Busca data específica de um feriado

### Frontend (React + TypeScript)
- **React 18** com TypeScript
- **TanStack Query** para gerenciamento de estado e cache
- **Tailwind CSS** para estilização responsiva
- **Shadcn/ui** para componentes consistentes
- **TanStack Router** para navegação type-safe

### Banco de Dados
- **Drizzle ORM** com SQLite
- **Cloudflare Durable Objects** para persistência
- **Cache inteligente** com TTL de 24 horas para dados de feriados

## 🚀 Instalação e Desenvolvimento

### Pré-requisitos
- Node.js >= 18.0.0
- npm >= 8.0.0
- Deno >= 2.0.0
- Deco CLI: `deno install -Ar -g -n deco jsr:@deco/cli`

### Configuração Inicial
```bash
# 1. Clonar o repositório
git clone https://github.com/seu-usuario/feriados-nacionais-banking.git
cd feriados-nacionais-banking

# 2. Instalar dependências
npm install

# 3. Configurar Deco
deco login
npm run configure

# 4. Iniciar desenvolvimento
npm run dev
```

### Comandos Disponíveis
```bash
# Desenvolvimento
npm run dev          # Inicia servidor + frontend em modo dev
npm run build        # Build do frontend para produção

# Geração de tipos
npm run gen          # Gera tipos para integrações Deco
npm run gen:self     # Gera tipos para tools próprias

# Deploy
npm run deploy       # Deploy para Cloudflare Workers
```

## 🌐 Acesso à Aplicação

### Desenvolvimento Local
- **Frontend**: http://localhost:4000
- **Backend**: http://localhost:8787
- **MCP Server**: http://localhost:8787/mcp

### Produção
- **URL Principal**: https://feriados-nacionais-banking.deco.page
- **MCP Server**: Disponível para instalação em projetos Deco

## 📱 Interface do Usuário

### Layout Responsivo
- **Duas colunas** em telas grandes (xl+)
- **Coluna única** em dispositivos móveis
- **Design limpo** com foco na usabilidade

### Componentes Principais
1. **Header** com título e descrição
2. **Lembrete importante** sobre limitações da ferramenta
3. **Verificador de data** (coluna esquerda)
4. **Tabela de feriados** (coluna direita)
5. **Footer** com informações da fonte

### Experiência do Usuário
- **Feedback visual claro** para resultados de verificação
- **Cores semânticas**: Verde (é feriado), Cinza (não é feriado), Vermelho (erro)
- **Loading states** durante verificações
- **Validação em tempo real** de formato de data

## 🔧 Tecnologias e Dependências

### Core Dependencies
```json
{
  "@deco/workers-runtime": "^0.2.20",
  "react": "^18.2.0",
  "typescript": "^5.0.0",
  "tailwindcss": "^3.3.0",
  "zod": "^3.24.2"
}
```

### Dev Dependencies
```json
{
  "@deco/cli": "^0.5.12",
  "vite": "^4.4.0",
  "@tanstack/react-query": "^4.29.0",
  "@tanstack/react-router": "^1.0.0"
}
```

## 📋 Estrutura do Projeto

```
feriados-nacionais-banking/
├── server/                 # Backend MCP Server
│   ├── main.ts            # Entry point do servidor
│   ├── tools.ts           # Definição das tools
│   ├── views.ts           # Configuração das views
│   ├── schema.ts          # Schema do banco de dados
│   └── wrangler.toml      # Configuração Cloudflare
├── view/                   # Frontend React
│   ├── src/
│   │   ├── components/    # Componentes UI
│   │   ├── routes/        # Rotas da aplicação
│   │   ├── lib/           # Hooks e utilitários
│   │   └── main.tsx       # Entry point React
│   └── package.json       # Dependências frontend
├── package.json            # Workspace root
└── README.md              # Esta documentação
```

## 🎯 Casos de Uso

### Para Usuários Finais
- **Verificar rapidamente** se uma data é feriado
- **Consultar calendário completo** de feriados de um ano
- **Planejar atividades** considerando feriados bancários

### Para Desenvolvedores
- **Integrar feriados** em aplicações financeiras
- **Automatizar verificações** de datas com AI agents
- **Usar como MCP server** em projetos Deco

### Para Instituições Financeiras
- **Referência oficial** para feriados bancários
- **Integração via API** para sistemas internos
- **Conformidade** com calendário ANBIMA

## ⚠️ Limitações e Considerações

### Escopo da Ferramenta
- **Apenas feriados nacionais** bancários oficiais da ANBIMA
- **Não inclui** feriados estaduais, regionais ou municipais
- **Pode não refletir** calendário de outros órgãos ou instituições

### Exemplos de Limitações
- **Segunda-feira de carnaval** pode ser ponto facultativo em algumas organizações
- **Feriados municipais** não são considerados
- **Ponto facultativo** não é tratado pela ferramenta

## 🤝 Contribuição

### Como Contribuir
1. **Fork** o repositório
2. **Crie uma branch** para sua feature (`git checkout -b feature/nova-funcionalidade`)
3. **Commit** suas mudanças (`git commit -am 'Adiciona nova funcionalidade'`)
4. **Push** para a branch (`git push origin feature/nova-funcionalidade`)
5. **Abra um Pull Request**

### Padrões de Código
- **TypeScript** para type safety
- **ESLint** para qualidade de código
- **Prettier** para formatação
- **Conventional Commits** para mensagens de commit

## 📄 Licença

Este projeto está licenciado sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.

## 🙏 Agradecimentos

- **ANBIMA** pela disponibilização dos dados oficiais de feriados
- **Deco** pela plataforma de desenvolvimento MCP
- **Cloudflare** pela infraestrutura de Workers
- **Comunidade open source** pelos projetos utilizados

## 📞 Suporte

### Issues e Bugs
- **GitHub Issues**: [Reportar problema](https://github.com/seu-usuario/feriados-nacionais-banking/issues)
- **Documentação**: Este README e código fonte
- **Comunidade**: Discussões no GitHub

### Contato
- **Email**: seu-email@exemplo.com
- **GitHub**: [@seu-usuario](https://github.com/seu-usuario)

---

**🎯 Sistema completo e profissional para consulta de feriados bancários nacionais, desenvolvido com as melhores práticas de desenvolvimento web e integração MCP.**

**⭐ Se este projeto foi útil para você, considere dar uma estrela no repositório!**
