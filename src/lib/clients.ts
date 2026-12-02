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
