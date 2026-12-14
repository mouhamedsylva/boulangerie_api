import { MigrationInterface, QueryRunner } from 'typeorm'

// Factures des dépenses (fiche + dépenses couvertes) et leurs photos.
// Les photos sont dans une table à part : elles ne sont lues qu'à la demande.
export class Factures1796470000000 implements MigrationInterface {
  name = 'Factures1796470000000'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      "CREATE TABLE `factures` (`id` varchar(40) NOT NULL, `rang` int NOT NULL DEFAULT '0', `reference` varchar(40) NOT NULL, `numero` varchar(80) NULL, " +
        "`fournisseur` varchar(160) NOT NULL, `date` date NOT NULL, `montant` int NOT NULL DEFAULT '0', `depenses` json NULL, `photos` json NULL, `extra` json NULL, " +
        'INDEX `IDX_factures_date` (`date`), PRIMARY KEY (`id`)) ENGINE=InnoDB',
    )
    await queryRunner.query(
      "CREATE TABLE `facture_photos` (`id` varchar(40) NOT NULL, `factureId` varchar(40) NOT NULL, `type` varchar(40) NOT NULL, `taille` int NOT NULL DEFAULT '0', " +
        '`le` varchar(30) NOT NULL, `contenu` longblob NOT NULL, INDEX `IDX_facture_photos_facture` (`factureId`), PRIMARY KEY (`id`)) ENGINE=InnoDB',
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE `facture_photos`')
    await queryRunner.query('DROP TABLE `factures`')
  }
}
