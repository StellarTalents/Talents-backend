ALTER TABLE "payouts" ADD COLUMN "idempotencyKey" TEXT;
CREATE UNIQUE INDEX "payouts_idempotencyKey_key" ON "payouts"("idempotencyKey");
