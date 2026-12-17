# The Android signing key

Android installs an update only if it is signed with the same key as the copy already installed. "Check for updates" in Settings (`docs/decisions-log.md` item 28) therefore works on Android only if every release is signed with one permanent key.

## The key

- Made 2026-12-17: a PKCS12 keystore holding one 4096-bit RSA key, alias `ztd`, with a self-signed certificate valid until 2054-05-04. Android's documentation asks for at least 25 years.
- The certificate's SHA-256 fingerprint, which is public, is in `signing-certificate-sha256.txt`:

  `44:41:83:04:6D:F3:53:A8:9A:BE:43:25:A3:54:6A:A0:D9:30:F7:3E:F6:01:7F:B3:75:AF:0E:8B:5C:EE:AA:81`

- The key and its password are **not in this repository** and must never be. The owner keeps them privately.
- GitHub keeps them as two repository secrets (Settings, Secrets and variables, Actions), so that the build can sign. Nobody can read them back from there:
  - `ANDROID_KEYSTORE_B64`: the keystore, base64, on one line.
  - `ANDROID_KEYSTORE_PASSWORD`: its password.

No release so far has been signed with this key; the next version will be the first. 0.1.0 and 0.2.0 were each signed with a key made for that build, so on Android they must be removed, after a backup, before a later version is installed. An earlier permanent key, made when the programs were first built (decisions log, section 25), was lost before any release used it and is retired.

## What the build checks (`.github/workflows/programs.yml`)

- With the secrets set, the package is signed with them, and the build stops unless the package's certificate is the one in `signing-certificate-sha256.txt`. This catches a wrong or damaged value pasted into a secret.
- Without the secrets, the build signs with a key made for that build. That is enough for testing. Such a package is never published: the release job refuses it.

## Keeping it

- **Lost:** no later version could update the app on Android; everyone would have to remove it and reinstall, losing progress they had not backed up. Keep at least two private copies.
- **Leaked:** someone could sign a fake version that Android would install over the real one. A fake published outside this repository's releases cannot reach "Check for updates", which downloads only from this repository's own releases, but a person who installs it by hand gets it.
- **Replacing the key** is possible only on Android 9 and later, through key rotation in APK Signature Scheme v3. Android 7.0 to 8.1, which this app supports, cannot follow a rotation, so people on those versions would have to reinstall. If the key is ever replaced, record the new fingerprint here and in `signing-certificate-sha256.txt` in the same change.
