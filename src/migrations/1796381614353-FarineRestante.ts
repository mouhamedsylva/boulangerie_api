import { MigrationInterface, QueryRunner } from "typeorm";

export class FarineRestante1796381614353 implements MigrationInterface {
    name = 'FarineRestante1796381614353'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`farine\` ADD \`restant\` decimal(8,2) NULL`);
        await queryRunner.query(`ALTER TABLE \`farine\` CHANGE \`kg\` \`kg\` decimal(8,2) NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`farine\` CHANGE \`kg\` \`kg\` decimal(8,2) NOT NULL DEFAULT '0.00'`);
        await queryRunner.query(`ALTER TABLE \`farine\` DROP COLUMN \`restant\``);
    }

}
