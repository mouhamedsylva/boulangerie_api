// Validation des corps de requête (class-validator).
// Les champs inconnus sont acceptés et conservés dans la colonne `extra`.
import { Type } from 'class-transformer'
import {
  ArrayMinSize, IsArray, IsBoolean, IsIn, IsInt, IsNotEmpty, IsNumber, IsObject, IsOptional, IsString, Matches, Min, ValidateNested, ValidateIf,
} from 'class-validator'

const DATE = /^\d{4}-\d{2}-\d{2}$/
const MSG_DATE = 'doit être une date AAAA-MM-JJ'

export class ParametresDto {
  @IsOptional() @IsString() @IsNotEmpty() nomBoulangerie?: string
  @IsOptional() @IsString() adresse?: string
  @IsOptional() @IsString() telephone?: string
  @IsOptional() @ValidateIf((_, v) => v !== null) @IsString() pinHash?: string | null
}

export class ProduitDto {
  @IsOptional() @IsString() id?: string
  @IsString() @IsNotEmpty({ message: 'Le nom est obligatoire' }) nom: string
  @Type(() => Number) @IsInt() @Min(0) prix: number
  @IsOptional() @IsBoolean() actif?: boolean
  @IsOptional() @IsString() categorie?: string
  @IsOptional() @IsString() image?: string
  @IsOptional() @IsIn(['boulangerie', 'patisserie']) activite?: string
}

export class SaisieDto {
  @IsOptional() @ValidateIf((_, v) => v !== null) @IsInt() @Min(0) fabrique?: number | null
  @IsOptional() @ValidateIf((_, v) => v !== null) @IsInt() @Min(0) vendu?: number | null
  @IsOptional() @ValidateIf((_, v) => v !== null) @IsInt() @Min(0) prixVente?: number | null
}

export class DepenseDto {
  @IsOptional() @IsString() id?: string
  @Matches(DATE, { message: `date ${MSG_DATE}` }) date: string
  @IsString() @IsNotEmpty({ message: "L'article est obligatoire" }) article: string
  @IsOptional() @IsString() quantite?: string
  @IsInt() @Min(0) montant: number
  // À acheter, acheté(e) partiellement (paye = somme déjà payée) ou acheté(e) ; stockés dans extra
  @IsOptional() @IsIn(['a-acheter', 'partiel', 'achete'], { message: 'statut : a-acheter, partiel ou achete' }) statut?: string
  @IsOptional() @IsInt() @Min(0) paye?: number
}

export class AbonnementDto {
  @IsOptional() @IsString() id?: string
  @IsString() @IsNotEmpty() nom: string
  @IsInt() @Min(0) montant: number
  @IsInt() @Min(1) duree: number
  @IsIn(['jours', 'semaines', 'mois']) unite: string
  @Matches(DATE, { message: `debut ${MSG_DATE}` }) debut: string
  @Matches(DATE, { message: `fin ${MSG_DATE}` }) fin: string
  @IsOptional() @IsInt() @Min(0) renouvellements?: number
  @IsOptional() @IsBoolean() archive?: boolean
  // Paiements couvrant la période en cours et pains pris avec l'abonnement ; stockés dans extra
  @IsOptional() @IsInt() @Min(1) periodes?: number
  @IsOptional() @IsArray() prises?: Record<string, unknown>[]
}

export class LigneDto {
  @IsString() produitId: string
  @IsString() nom: string
  @IsInt() @Min(0) quantite: number
  @IsInt() @Min(0) prix: number
  // Livraison : pains réellement pris dans le stock d'un autre produit (ex. 5 Pains Longs faits
  // avec 15 Petits Pains) ; stockés dans extra
  @IsOptional() @IsString() stockProduitId?: string
  @IsOptional() @IsInt() @Min(0) stockQuantite?: number
}

export class EvenementDto {
  @IsString() le: string
  @IsString() action: string
}

export class LivraisonDto {
  @IsOptional() @IsString() id?: string
  @IsString() @IsNotEmpty() numero: string
  @Matches(DATE, { message: `date ${MSG_DATE}` }) date: string
  @IsOptional() @IsString() heure?: string
  @IsString() @IsNotEmpty({ message: 'Le client est obligatoire' }) client: string
  @IsOptional() @IsString() telephone?: string
  @IsOptional() @IsString() lieu?: string
  @IsOptional() @IsString() livreur?: string
  @IsOptional() @IsString() note?: string
  @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => LigneDto) lignes: LigneDto[]
  @IsOptional() @IsIn(['a-livrer', 'livree', 'annulee']) statut?: string
  @IsOptional() @IsBoolean() paye?: boolean
  // Pains pris dans le stock de la boutique (true) ou produits à part (false) ; stocké dans extra
  @IsOptional() @IsBoolean() depuisBoutique?: boolean
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => EvenementDto) historique?: EvenementDto[]
}

export class StatutLivraisonDto {
  @IsIn(['a-livrer', 'livree', 'annulee']) statut: 'a-livrer' | 'livree' | 'annulee'
  @IsOptional() @IsString() motif?: string
}

export class EncaisserReleveDto {
  @Matches(/^\d{4}-\d{2}(-\d{2})?$/, { message: 'mois doit être AAAA-MM' }) mois: string
  @IsString() @IsNotEmpty() cle: string
}

export class VenteDto {
  @IsOptional() @IsString() id?: string
  @IsString() @IsNotEmpty() numero: string
  @Matches(DATE, { message: `date ${MSG_DATE}` }) date: string
  @IsOptional() @IsString() le?: string
  @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => LigneDto) lignes: LigneDto[]
  @IsInt() @Min(0) total: number
  @IsIn(['especes', 'wave', 'orange-money']) mode: string
  @IsOptional() @ValidateIf((_, v) => v !== null) @IsInt() @Min(0) recu?: number | null
  @IsOptional() @IsBoolean() annule?: boolean
}

export class ComptageDto {
  @IsOptional() @IsString() id?: string
  @Matches(DATE, { message: `date ${MSG_DATE}` }) date: string
  @IsOptional() @IsString() le?: string
  @IsInt() @Min(0) montant: number
  @IsOptional() @IsString() note?: string
  @IsOptional() @IsIn(['boulangerie', 'patisserie']) activite?: string
  // Fermeture de la caisse : somme laissée dans la caisse (le reste est emporté) et par qui
  @IsOptional() @IsInt() @Min(0) laisse?: number
  @IsOptional() @IsString() emportePar?: string
}

export class ImportDto {
  @IsOptional() @IsObject() parametres?: Record<string, unknown>
  @IsOptional() @IsArray() produits?: Record<string, unknown>[]
  @IsOptional() @IsObject() saisies?: Record<string, Record<string, Record<string, unknown>>>
  @IsOptional() @IsArray() abonnements?: Record<string, unknown>[]
  @IsOptional() @IsArray() depenses?: Record<string, unknown>[]
  @IsOptional() @IsArray() livraisons?: Record<string, unknown>[]
  @IsOptional() @IsArray() ventes?: Record<string, unknown>[]
  @IsOptional() @IsArray() comptages?: Record<string, unknown>[]
  @IsOptional() @IsArray() farine?: Record<string, unknown>[]
  @IsOptional() @IsArray() invendus?: Record<string, unknown>[]
  @IsOptional() @IsArray() clotures?: Record<string, unknown>[]
  @IsOptional() @IsArray() repas?: Record<string, unknown>[]
  @IsOptional() @IsArray() wave?: Record<string, unknown>[]
  @IsOptional() @IsArray() versements?: Record<string, unknown>[]
  @IsOptional() @IsArray() decharges?: Record<string, unknown>[]
  @IsOptional() @IsArray() sacs?: Record<string, unknown>[]
  @IsOptional() @IsArray() matieres?: Record<string, unknown>[]
  @IsOptional() @IsArray() journal?: Record<string, unknown>[]
  @IsOptional() @IsArray() mouvements?: Record<string, unknown>[]
  @IsOptional() @IsArray() factures?: Record<string, unknown>[]
}

export class PeriodeDto {
  @IsOptional() @Matches(DATE, { message: `debut ${MSG_DATE}` }) debut?: string
  @IsOptional() @Matches(DATE, { message: `fin ${MSG_DATE}` }) fin?: string
  // Boulangerie ou Pâtisserie (absent = les deux)
  @IsOptional() @IsIn(['boulangerie', 'patisserie'], { message: 'activite : boulangerie ou patisserie' }) activite?: string
}

export class FarineDto {
  @IsOptional() @IsString() id?: string
  @Matches(DATE, { message: `date ${MSG_DATE}` }) date: string
  @IsOptional() @ValidateIf((_, v) => v !== null) @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }, { message: 'kg doit être un nombre' }) @Min(0, { message: 'kg ne peut pas être négatif' }) kg?: number | null
  @IsOptional() @ValidateIf((_, v) => v !== null) @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }, { message: 'kgPatisserie doit être un nombre' }) @Min(0, { message: 'kgPatisserie ne peut pas être négatif' }) kgPatisserie?: number | null
  @IsOptional() @ValidateIf((_, v) => v !== null) @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }, { message: 'restant doit être un nombre' }) @Min(0, { message: 'restant ne peut pas être négatif' }) restant?: number | null
}

export class InvenduDto {
  @IsOptional() @IsString() id?: string
  @Matches(DATE, { message: `date ${MSG_DATE}` }) date: string
  @IsString() @IsNotEmpty() produitId: string
  @IsOptional() @IsInt() @Min(0) jete?: number
  @IsOptional() @IsInt() @Min(0) donne?: number
  @IsOptional() @IsInt() @Min(0) revendu?: number
  @IsOptional() @IsInt() @Min(0) transforme?: number
  @IsOptional() @ValidateIf((_, v) => v !== null) @IsInt() @Min(0) prixRevente?: number | null
}

export class ClotureDto {
  @IsOptional() @IsString() id?: string
  @Matches(DATE, { message: `date ${MSG_DATE}` }) date: string
  @IsOptional() @IsString() le?: string
  @IsOptional() @IsObject() recap?: Record<string, unknown>
  @IsOptional() @ValidateIf((_, v) => v !== null) @IsString() note?: string | null
}

export class VersementDto {
  @IsOptional() @IsString() id?: string
  @Matches(DATE, { message: `date ${MSG_DATE}` }) date: string
  @IsInt({ message: 'montant doit être un nombre entier' }) @Min(0, { message: 'montant ne peut pas être négatif' }) montant: number
}

export class DechargeDto {
  @IsOptional() @IsString() id?: string
  @IsOptional() @IsString() numero?: string
  @Matches(DATE, { message: `debut ${MSG_DATE}` }) debut: string
  @Matches(DATE, { message: `fin ${MSG_DATE}` }) fin: string
  @Matches(DATE, { message: `date ${MSG_DATE}` }) date: string
  @IsInt({ message: 'total doit être un nombre entier' }) @Min(0, { message: 'total ne peut pas être négatif' }) total: number
  @IsInt({ message: 'montant doit être un nombre entier' }) @Min(0, { message: 'montant ne peut pas être négatif' }) montant: number
  @IsOptional() @ValidateIf((_, v) => v !== null) @IsInt() @Min(0) reste?: number | null
  @IsOptional() @ValidateIf((_, v) => v !== null) @IsString() signature?: string | null
  @IsOptional() @IsString() proprietaire?: string
  @IsOptional() @IsString() remisPar?: string
  @IsOptional() @IsString() note?: string
}

export class WaveDto {
  @IsOptional() @IsString() id?: string
  @Matches(DATE, { message: `date ${MSG_DATE}` }) date: string
  @IsInt({ message: 'montant doit être un nombre entier' }) @Min(0, { message: 'montant ne peut pas être négatif' }) montant: number
}

export class SacDto {
  @IsOptional() @IsString() id?: string
  @Matches(DATE, { message: `date ${MSG_DATE}` }) date: string
  @IsInt({ message: 'sacs doit être un nombre entier' }) @Min(0, { message: 'sacs ne peut pas être négatif' }) sacs: number
  @IsInt({ message: 'prix doit être un nombre entier' }) @Min(0, { message: 'prix ne peut pas être négatif' }) prix: number
}

export class RepasDto {
  @IsOptional() @IsString() id?: string
  @Matches(DATE, { message: `date ${MSG_DATE}` }) date: string
  @IsOptional() @ValidateIf((_, v) => v !== null) @IsInt() @Min(0) petitDejeuner?: number | null
  @IsOptional() @ValidateIf((_, v) => v !== null) @IsInt() @Min(0) dejeuner?: number | null
}

export class MatiereDto {
  @IsOptional() @IsString() id?: string
  @IsString() @IsNotEmpty({ message: 'nom obligatoire' }) nom: string
  @IsString() @IsNotEmpty({ message: 'unite obligatoire' }) unite: string
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }, { message: 'prix doit être un nombre (2 décimales au plus)' }) @Min(0, { message: 'prix ne peut pas être négatif' }) prix: number
}

export class FactureDto {
  @IsOptional() @IsString() id?: string
  @IsOptional() @IsString() reference?: string
  @IsOptional() @ValidateIf((_, v) => v !== null) @IsString() numero?: string | null
  @IsString() @IsNotEmpty({ message: 'Le fournisseur est obligatoire' }) fournisseur: string
  @Matches(DATE, { message: `date ${MSG_DATE}` }) date: string
  @IsInt({ message: 'montant doit être un nombre entier' }) @Min(0, { message: 'montant ne peut pas être négatif' }) montant: number
  @IsOptional() @IsArray() @IsString({ each: true }) depenses?: string[]
  @IsOptional() @IsArray() photos?: Record<string, unknown>[]
}

export class PhotoDto {
  @IsString() @Matches(/^[\w-]{1,40}$/, { message: 'id de photo invalide' }) id: string
  @IsString() @IsNotEmpty({ message: 'Photo manquante' }) image: string
}

export class JournalDto {
  @IsOptional() @IsString() id?: string
  @Matches(DATE, { message: `date ${MSG_DATE}` }) date: string
  @IsString() @IsNotEmpty() le: string
  @IsString() @IsNotEmpty() action: string
  @IsOptional() @IsObject() details?: Record<string, unknown>
}

export class MouvementDto {
  @IsOptional() @IsString() id?: string
  @Matches(DATE, { message: `date ${MSG_DATE}` }) date: string
  @IsString() @IsNotEmpty() matiereId: string
  @IsIn(['achat', 'inventaire', 'perte'], { message: 'type : achat, inventaire ou perte' }) type: string
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 3 }, { message: 'quantite doit être un nombre' }) @Min(0) quantite: number
  @IsOptional() @ValidateIf((_, v) => v !== null) @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) prix?: number | null
}
