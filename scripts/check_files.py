#!/usr/bin/env python3
"""Compute git blob SHA-1, byte size and last-2-bytes for every file destined
for the arenis repo. Output is both printed and saved to scripts/blob_shas.txt
so it can be used to verify the GitHub push byte-for-byte afterwards."""
import hashlib
import os

os.chdir("/home/z/my-project")

# Batch-1 files that exist locally UNCHANGED (README, .gitignore, .env.example
# and package.json were created/modified specifically for the repo, so they are
# not compared byte-for-byte).
BATCH1 = [
    "tsconfig.json", "next.config.ts", "tailwind.config.ts", "postcss.config.mjs",
    "eslint.config.mjs", "components.json", "prisma/schema.prisma",
    "public/robots.txt",
]
BATCH2 = [
    "src/app/layout.tsx", "src/app/page.tsx", "src/app/globals.css",
    "src/components/providers.tsx", "src/app/api/route.ts",
    "src/app/api/courts/route.ts", "src/app/api/courts/[id]/route.ts",
    "src/app/api/reservations/route.ts", "src/app/api/reservations/[id]/route.ts",
    "src/app/api/settings/route.ts", "src/app/api/stats/route.ts",
    "src/lib/admin-auth.ts", "src/lib/api.ts", "src/lib/db.ts", "src/lib/seed.ts",
    "src/lib/slots.ts", "src/lib/store.ts", "src/lib/types.ts", "src/lib/utils.ts",
    "src/hooks/use-mobile.ts", "src/hooks/use-toast.ts",
]
UI = [
    "alert-dialog", "button", "drawer", "input", "label", "select", "separator",
    "skeleton", "sonner", "switch", "textarea", "toast", "toaster",
]
BATCH3_UI = [f"src/components/ui/{n}.tsx" for n in UI]
TENNIS = [
    "admin-app", "admin-courts", "admin-dashboard", "admin-login",
    "admin-reservations", "admin-settings", "booking-view", "bookings-view",
    "home-view", "profile-view", "shared", "user-app", "visuals",
]
BATCH3_TENNIS = [f"src/components/tennis/{n}.tsx" for n in TENNIS]

ALL = BATCH1 + BATCH2 + BATCH3_UI + BATCH3_TENNIS

lines = []
for p in ALL:
    d = open(p, "rb").read()
    sha = hashlib.sha1(b"blob %d\x00" % len(d) + d).hexdigest()
    lines.append(f"{sha}  {len(d):>6}  {d[-2:]!r:12}  {p}")

out = "\n".join(lines)
print(out)
with open("/home/z/my-project/scripts/blob_shas.txt", "w") as f:
    f.write(out + "\n")
print(f"\nTOTAL FILES: {len(ALL)}")
