import { MigrationInterface, QueryRunner } from 'typeorm'

// Boulangerie et Pâtisserie : activité des produits et des comptages de caisse
// (les lignes existantes restent en boulangerie)
export class Activites1796400000000 implements MigrationInterface {
  name = 'Activites1796400000000'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query("ALTER TABLE `produits` ADD `activite` varchar(20) NOT NULL DEFAULT 'boulangerie'")
    await queryRunner.query("ALTER TABLE `comptages` ADD `activite` varchar(20) NOT NULL DEFAULT 'boulangerie'")
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE `comptages` DROP COLUMN `activite`')
    await queryRunner.query('ALTER TABLE `produits` DROP COLUMN `activite`')
  }
}
