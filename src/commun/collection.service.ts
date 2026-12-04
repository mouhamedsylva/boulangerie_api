// Service générique pour une collection identifiée par `id` (produits, dépenses,
// abonnements, livraisons, tickets, comptages) : lister, lire, créer, upsert, supprimer.
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common'
import { Brackets, DataSource, EntityManager, EntityTarget, ObjectLiteral } from 'typeorm'
import { Objet, verifierDate } from './mappeurs'

export interface DefinitionCollection<E> {
  entite: EntityTarget<E>
  alias: string
  libelle: string // pour les messages : « Produit », « Dépense »…
  versEntite: (f: Objet, rang: number) => E
  versFront: (e: E) => Objet
  // Lignes enfants (bons de livraison, tickets)
  enfants?: { entite: EntityTarget<ObjectLiteral>; cle: string }
  avecDate?: boolean
}

export interface FiltreListe {
  debut?: string
  fin?: string
  [champ: string]: string | undefined
}

export const nouvelId = () => `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

export class CollectionService<E extends ObjectLiteral & { id: string; rang: number }> {
  constructor(
    protected readonly ds: DataSource,
    protected readonly def: DefinitionCollection<E>,
  ) {}

  protected repo(m: EntityManager = this.ds.manager) {
    return m.getRepository<E>(this.def.entite)
  }

  // Entités brutes, triées dans l'ordre d'origine
  async entites(filtre: FiltreListe = {}, m?: EntityManager): Promise<E[]> {
    const { alias } = this.def
    const q = this.repo(m).createQueryBuilder(alias)
    if (this.def.enfants) q.leftJoinAndSelect(`${alias}.lignes`, 'lignes')
    const { debut, fin, ...champs } = filtre
    if (this.def.avecDate) {
      if (debut) q.andWhere(`${alias}.date >= :debut`, { debut: verifierDate(debut, 'debut') })
      if (fin) q.andWhere(`${alias}.date <= :fin`, { fin: verifierDate(fin, 'fin') })
    }
    const colonnes = this.repo(m).metadata.columns.map((c) => c.propertyName)
    for (const [k, v] of Object.entries(champs)) {
      if (v === undefined || v === '') continue
      // Seules les vraies colonnes de la table peuvent servir de filtre
      if (!colonnes.includes(k)) throw new BadRequestException(`Filtre inconnu : ${k}`)
      q.andWhere(new Brackets((b) => b.where(`${alias}.${k} = :${k}`, { [k]: v })))
    }
    return q.orderBy(`${alias}.rang`, 'ASC').addOrderBy(`${alias}.id`, 'ASC').getMany()
  }

  async lister(filtre: FiltreListe = {}): Promise<Objet[]> {
    return (await this.entites(filtre)).map((e) => this.def.versFront(e))
  }

  protected async trouver(id: string, m?: EntityManager): Promise<E | null> {
    const relations = this.def.enfants ? ['lignes'] : []
    return this.repo(m).findOne({ where: { id } as any, relations })
  }

  async lire(id: string): Promise<Objet> {
    const e = await this.trouver(id)
    if (!e) throw new NotFoundException(`${this.def.libelle} introuvable : ${id}`)
    return this.def.versFront(e)
  }

  // Création stricte : refusée si l'identifiant existe déjà
  async creer(f: Objet): Promise<Objet> {
    const id = f.id ? String(f.id) : nouvelId()
    if (await this.trouver(id)) throw new ConflictException(`${this.def.libelle} déjà existant : ${id}`)
    return this.enregistrer({ ...f, id })
  }

  // Upsert : crée ou remplace entièrement l'élément (utilisé par la synchronisation du front)
  async enregistrer(f: Objet, m?: EntityManager, rangImpose?: number): Promise<Objet> {
    const travail = async (tm: EntityManager) => {
      const id = String(f.id ?? nouvelId())
      const existant = await this.repo(tm).findOne({ where: { id } as any })
      let rang = rangImpose
      if (rang === undefined) {
        if (existant) rang = existant.rang
        else {
          const max = await this.repo(tm).createQueryBuilder('x').select('MAX(x.rang)', 'max').getRawOne<{ max: number | null }>()
          rang = (max?.max ?? -1) + 1
        }
      }
      const entite = this.def.versEntite({ ...f, id }, rang)
      const { lignes, ...parent } = entite as E & { lignes?: ObjectLiteral[] }
      await this.repo(tm).save(parent as unknown as E)
      if (this.def.enfants) {
        const repoEnfant = tm.getRepository(this.def.enfants.entite)
        await repoEnfant.delete({ [this.def.enfants.cle]: id })
        if (lignes?.length) await repoEnfant.save(lignes)
      }
      return id
    }
    const id = m ? await travail(m) : await this.ds.transaction(travail)
    const e = await this.trouver(id, m)
    return this.def.versFront(e as E)
  }

  async supprimer(id: string): Promise<{ supprime: string }> {
    const r = await this.repo().delete({ id } as any)
    if (!r.affected) throw new NotFoundException(`${this.def.libelle} introuvable : ${id}`)
    return { supprime: id }
  }

  async compter(m?: EntityManager): Promise<number> {
    return this.repo(m).count()
  }
}
