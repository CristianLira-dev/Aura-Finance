# Integração SideRays

O componente anexado foi integrado ao fundo da Hero Section da Landing Page com `ogl`, cores alinhadas à identidade AuraFinance (`#3ecf8e` e `#75aaf9`) e intensidade reduzida para preservar a leitura do hero.

O efeito usa uma camada absoluta com `pointer-events: none`, enquanto o conteúdo da Hero e a régua inferior permanecem acima do canvas com `z-index` explícito. A inicialização é condicionada à visibilidade por `IntersectionObserver`, há limpeza de animação, listeners e contexto WebGL, e um fallback silencioso quando o navegador não consegue criar WebGL.

A Landing Page foi aberta em ambiente local e não foram observados erros no console do navegador. A composição, os CTAs e o mockup do dashboard continuam legíveis e interativos.
