/**
 * A brand's mark: `path` is the `d` of one path on a 24 by 24 grid, `hosts`
 * the registrable hosts that mean the brand (a subdomain of one does too).
 */
export interface Brand {
  readonly slug: BrandSlug;
  readonly title: string;
  readonly path: string;
  readonly hosts: readonly string[];
}

/** Every brand's slug. */
export type BrandSlug =
  | 'github'
  | 'gitlab'
  | 'codeberg'
  | 'x'
  | 'bluesky'
  | 'mastodon'
  | 'threads'
  | 'youtube'
  | 'twitch'
  | 'discord'
  | 'reddit'
  | 'instagram'
  | 'facebook'
  | 'tiktok'
  | 'telegram'
  | 'whatsapp'
  | 'signal'
  | 'matrix'
  | 'substack'
  | 'medium'
  | 'patreon'
  | 'kofi'
  | 'opencollective'
  | 'steam'
  | 'itchdotio'
  | 'spotify'
  | 'bandcamp'
  | 'soundcloud'
  | 'figma'
  | 'notion'
  | 'obsidian'
  | 'npm'
  | 'cloudflare'
  | 'vercel'
  | 'googledrive'
  | 'googledocs'
  | 'dropbox'
  | 'trello'
  | 'linear'
  | 'stackoverflow'
  | 'wikipedia'
  | 'cardano';

export const github: Brand & { readonly slug: 'github' };
export const gitlab: Brand & { readonly slug: 'gitlab' };
export const codeberg: Brand & { readonly slug: 'codeberg' };
export const x: Brand & { readonly slug: 'x' };
export const bluesky: Brand & { readonly slug: 'bluesky' };
export const mastodon: Brand & { readonly slug: 'mastodon' };
export const threads: Brand & { readonly slug: 'threads' };
export const youtube: Brand & { readonly slug: 'youtube' };
export const twitch: Brand & { readonly slug: 'twitch' };
export const discord: Brand & { readonly slug: 'discord' };
export const reddit: Brand & { readonly slug: 'reddit' };
export const instagram: Brand & { readonly slug: 'instagram' };
export const facebook: Brand & { readonly slug: 'facebook' };
export const tiktok: Brand & { readonly slug: 'tiktok' };
export const telegram: Brand & { readonly slug: 'telegram' };
export const whatsapp: Brand & { readonly slug: 'whatsapp' };
export const signal: Brand & { readonly slug: 'signal' };
export const matrix: Brand & { readonly slug: 'matrix' };
export const substack: Brand & { readonly slug: 'substack' };
export const medium: Brand & { readonly slug: 'medium' };
export const patreon: Brand & { readonly slug: 'patreon' };
export const kofi: Brand & { readonly slug: 'kofi' };
export const opencollective: Brand & { readonly slug: 'opencollective' };
export const steam: Brand & { readonly slug: 'steam' };
export const itchdotio: Brand & { readonly slug: 'itchdotio' };
export const spotify: Brand & { readonly slug: 'spotify' };
export const bandcamp: Brand & { readonly slug: 'bandcamp' };
export const soundcloud: Brand & { readonly slug: 'soundcloud' };
export const figma: Brand & { readonly slug: 'figma' };
export const notion: Brand & { readonly slug: 'notion' };
export const obsidian: Brand & { readonly slug: 'obsidian' };
export const npm: Brand & { readonly slug: 'npm' };
export const cloudflare: Brand & { readonly slug: 'cloudflare' };
export const vercel: Brand & { readonly slug: 'vercel' };
export const googledrive: Brand & { readonly slug: 'googledrive' };
export const googledocs: Brand & { readonly slug: 'googledocs' };
export const dropbox: Brand & { readonly slug: 'dropbox' };
export const trello: Brand & { readonly slug: 'trello' };
export const linear: Brand & { readonly slug: 'linear' };
export const stackoverflow: Brand & { readonly slug: 'stackoverflow' };
export const wikipedia: Brand & { readonly slug: 'wikipedia' };
export const cardano: Brand & { readonly slug: 'cardano' };
