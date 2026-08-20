# Integração Ollama no Aura Finance

A análise Ollama é executada somente no backend durante a prévia da importação. O frontend recebe apenas as transações normalizadas, a categoria sugerida, o nível de confiança e o indicador de revisão.

## Ollama local

Instale a Ollama e baixe um modelo compatível, por exemplo `qwen3:4b`. Em seguida, use estas variáveis no arquivo `.env` local:

```env
OLLAMA_ENABLED=true
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_MODEL=qwen3:4b
OLLAMA_API_KEY=
```

A API local não exige chave. O serviço deve estar ativo antes de iniciar o backend.

## Ollama Cloud

<<<<<<< HEAD
Para usar a API Cloud, crie uma chave na conta Ollama e coloque o valor somente no `.env` local. Nunca inclua a chave no React, no `.env.example`, em commits ou em mensagens de log:
=======
Para usar a API Cloud, crie uma chave na conta Ollama e coloque o valor somente no `.env` local. Nunca inclua a chave no React, em commits ou em mensagens de log:
>>>>>>> 1b27d00360ce5c3006f9c2fc3b9da3246550c7da

```env
OLLAMA_ENABLED=true
OLLAMA_BASE_URL=https://ollama.com
OLLAMA_MODEL=qwen3:4b
OLLAMA_API_KEY=sua-chave-local-nao-commitar
```

A integração envia `Authorization: Bearer <chave>` somente a partir do backend. Se a variável não estiver configurada ou a Ollama estiver indisponível, a prévia usa o parser determinístico existente e exibe o fallback na interface.

## Fluxo de análise

O parser atual continua identificando as transações de CSV, OFX e PDF. Durante a prévia, a Ollama recebe lotes de até 50 transações, a descrição, tipo, valor, data, categoria inicial e um histórico limitado de categorias escolhidas pelo próprio usuário. A resposta é exigida em JSON estruturado.

A IA pode sugerir tipo e categoria, mas a sugestão é validada contra as categorias permitidas. Confiança inferior a 72%, categoria `Outros` ou dúvida informada pelo modelo marca a linha como `Revisar IA`. O usuário continua podendo editar tudo e nenhuma transação é criada sem confirmação explícita.

## Credencial exposta

Se uma chave foi enviada em uma mensagem, imagem, terminal ou commit, revogue-a no painel da Ollama e gere outra antes de usar em produção. A chave antiga não deve ser reutilizada.
