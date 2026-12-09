/** Busca o texto de uma variante servida como arquivo estático. Falha em resposta não ok. */
export async function fetchScriptText(href: string): Promise<string> {
  const response = await fetch(href);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${href}: ${response.status} ${response.statusText}`);
  }
  return response.text();
}
