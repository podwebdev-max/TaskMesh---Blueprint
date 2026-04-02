-- Allow browser pairing requests to exist before a user signs in.
ALTER TABLE "device_pairing"
  ALTER COLUMN "userId" DROP NOT NULL;
