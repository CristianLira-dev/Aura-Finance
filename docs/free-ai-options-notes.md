# Opções gratuitas de IA para o Aura Finance

## Fontes oficiais consultadas

- Google Gemini API — preços e camadas: https://ai.google.dev/gemini-api/docs/pricing
  - A documentação oficial apresenta uma camada gratuita para modelos específicos, com entrada e saída de tokens sem cobrança, acesso ao Google AI Studio e limitações de uso.
  - A documentação também informa que, na camada gratuita, o conteúdo pode ser usado para melhoria dos produtos Google; isso deve ser considerado antes de enviar extratos financeiros.
  - Gemini 2.5 Flash e Gemini 2.5 Flash-Lite aparecem na documentação com preços de entrada/saída gratuitos na camada free, sujeitos a limites do modelo e da conta.

- Google Gemini API — limites: https://ai.google.dev/gemini-api/docs/rate-limits
  - Os limites são avaliados por RPM, TPM e RPD e aplicados por projeto.
  - A documentação informa que limites concretos variam por modelo e conta e podem mudar; a capacidade efetiva não é garantida.

- Ollama — saídas estruturadas: https://docs.ollama.com/capabilities/structured-outputs
  - O Ollama local aceita respostas JSON estruturadas por schema no campo format.
  - A documentação recomenda schemas reutilizáveis, temperatura baixa e validação de saída.
  - A documentação informa que Ollama Cloud não suporta structured outputs; a recomendação de privacidade é executar o modelo localmente.

## Recomendação para o projeto

Para custo zero e maior privacidade, preferir Ollama local com modelo Qwen ou Llama, usando saída JSON estruturada. Para uma implantação simples sem manter infraestrutura local, Gemini API Free pode ser usado como protótipo, mas os dados de extratos devem ser tratados com cuidado porque a camada gratuita pode usar conteúdo para melhoria dos produtos Google.

## Ollama API

- API: https://docs.ollama.com/api
  - A API é servida pela instalação local e usa a mesma interface com a base remota Ollama.

- Cloud: https://docs.ollama.com/cloud
  - A API direta em ollama.com requer conta e usa a variável OLLAMA_API_KEY para autenticação.
  - A configuração do projeto deve permitir alternar entre OLLAMA_BASE_URL local e https://ollama.com sem colocar a chave no frontend.
