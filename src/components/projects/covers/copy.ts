/**
 * Textos das capas que trocam com o idioma do site. top, caption e bottom são os rótulos de canto
 * e a legenda (HTML, fora do SVG); os que têm forma de código são iguais nos dois idiomas. O que é
 * do cliente (a agenda do Entre, o diálogo em alemão do Movies) fica como está nas cenas.
 */
export const coverCopy = {
  "estudio-entre": {
    top: { pt: "// agenda.tsx", en: "// agenda.tsx" },
    bottom: { pt: "sanity → astro", en: "sanity → astro" },
    aria: {
      pt: "Capa do Estúdio Entre: o letreiro da casa sobre a agenda, e um evento novo arrastado para o sábado",
      en: "Cover for Estúdio Entre: the venue's sign over the calendar, and a new event dragged onto Saturday",
    },
    caption: {
      pt: "// estúdio entre · a equipe publica sozinha",
      en: "// estúdio entre · the team publishes on its own",
    },
  },
  "agencia-multi-br": {
    top: { pt: "// lighthouse", en: "// lighthouse" },
    bottom: { pt: "next.js", en: "next.js" },
    aria: {
      pt: "Capa da Agência Multi BR: o site da agência numa janela de navegador e, por cima, uma auditoria de Core Web Vitals que termina com os três indicadores em bom",
      en: "Cover for Agência Multi BR: the agency's site in a browser window, with a Core Web Vitals audit on top that ends with all three metrics good",
    },
    caption: {
      pt: "// agência multi br · captar clientes e provar a técnica",
      en: "// agência multi br · win clients and prove the craft",
    },
    run: { pt: "Medir", en: "Run" },
    good: { pt: "bom", en: "good" },
    status: {
      pt: ["pronto para medir", "medindo", "os três em bom"],
      en: ["ready to measure", "measuring", "all three good"],
    },
  },
  "atlas-marine-solutions": {
    bottom: { pt: "en · es · fr · pt", en: "en · es · fr · pt" },
    aria: {
      pt: "Capa da Atlas Marine Solutions: globo pontilhado com os portos atendidos; o cursor para no Rio de Janeiro e as rotas saem dele",
      en: "Cover for Atlas Marine Solutions: a dotted globe with the ports served; the cursor stops on Rio de Janeiro and the routes leave from it",
    },
    top: { pt: "// 20 portos · 14 países", en: "// 20 ports · 14 countries" },
    caption: {
      pt: "// atlas marine solutions · flórida e rio, 4 idiomas",
      en: "// atlas marine solutions · florida and rio, 4 languages",
    },
  },
  "movies-bremen": {
    top: { pt: "// altersverifizierung", en: "// altersverifizierung" },
    bottom: { pt: "de · en", en: "de · en" },
    aria: {
      pt: "Capa do Movies Bremen: a verificação de idade some e aparece o letreiro Movies Event House sobre a bandeira",
      en: "Cover for Movies Bremen: the age check goes away and the Movies Event House sign shows over the flag",
    },
    caption: {
      pt: "// movies event house · discreto e claro, em alemão e inglês",
      en: "// movies event house · discreet and clear, in german and english",
    },
  },
  "danila-rizo-palmieri": {
    top: { pt: "// fuso.ts", en: "// fuso.ts" },
    bottom: { pt: "brt · et", en: "brt · et" },
    aria: {
      pt: "Capa da Danila Rizo Palmieri: o site no celular e, ao lado, o horário arrastado até o expediente comum de Brasília e Nova York",
      en: "Cover for Danila Rizo Palmieri: the site on a phone and, next to it, the time dragged to the business hours Brasília and New York share",
    },
    caption: {
      pt: "// danila rizo palmieri · rh do brasil para os eua",
      en: "// danila rizo palmieri · hr from brazil to the us",
    },
    book: { pt: "// agendar conversa", en: "// book a call" },
    cta: { pt: "Agendar conversa", en: "Book a call" },
    brasilia: { pt: "Brasília · BRT", en: "Brasília · BRT" },
    newYork: { pt: "Nova York · ET", en: "New York · ET" },
    hours: {
      pt: [
        ["7h", "5h"],
        ["9h", "7h"],
        ["11h", "9h"],
      ],
      en: [
        ["7am", "5am"],
        ["9am", "7am"],
        ["11am", "9am"],
      ],
    },
    status: {
      pt: ["fora do expediente nos EUA", "procurando horário", "expediente nos dois países"],
      en: ["outside US business hours", "finding a time", "business hours in both countries"],
    },
  },
} as const;
