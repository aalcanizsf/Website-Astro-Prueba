import { getCollection, type CollectionEntry } from 'astro:content';

export type Client = CollectionEntry<'clients'>['data'];

/** Todos los clientes, en el orden fijado en el CMS. */
export async function getClients(): Promise<Client[]> {
  const entries = await getCollection('clients');
  return entries
    .map(({ data }) => data)
    .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, 'es'));
}

/** Clientes que se pintan en la rejilla de la página de clientes. */
export function clientsForPage(clients: Client[]): Client[] {
  return clients.filter((client) => client.showOnClientsPage);
}

/** Clientes que se pintan en el carrusel de la portada. */
export function clientsForCarousel(clients: Client[]): Client[] {
  return clients.filter((client) => client.showInCarousel);
}

export function clientsFromKeys(clients: Client[], keys: string[]): Client[] {
  const byKey = new Map(clients.map((client) => [client.key, client]));
  const selected: Client[] = [];
  for (const key of new Set(keys)) {
    const client = byKey.get(key);
    if (client) selected.push(client);
    else console.warn(`Cliente destacado desconocido: ${key}`);
  }
  return selected;
}
