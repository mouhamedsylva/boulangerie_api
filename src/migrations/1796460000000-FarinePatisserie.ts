import { MigrationInterface, QueryRunner } from 'typeorm'

// Farine utilisée par la pâtisserie (même stock de farine que la boulangerie)
export class FarinePatisserie1796460000000 implements MigrationInterface {
  name = 'FarinePatisserie1796460000000'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE `farine` ADD `kg_patisserie` decimal(8,2) NULL AFTER `kg`')
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE `farine` DROP COLUMN `kg_patisserie`')
  }
}
