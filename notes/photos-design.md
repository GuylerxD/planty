# Plant photos: design

Goal: recognise the exact plant by its photo, not only by name. One photo per plant, camera or gallery.
The user asked for the smallest size; quality does not matter.

## Storage
- `plant.photo`: a JPEG data URL or null, inside the normal localStorage state. So backup, import, undo and multi-tab sync work without extra code.
- `shrinkPhoto(file)` (`src/photo.js`): longest side 400 px, quality 0.6, lower if needed; about 20-30 KB, never over 60,000 characters.
  30 plants stay near 1 MB of the ~5 MB. Re-encoding drops EXIF, including GPS.
- Normalization accepts only small `data:image/(jpeg|png|webp);base64,` strings; anything else becomes null (emoji shown).
- Saving a photo uses `tryUpdate()`: without room nothing changes and the user is told.
- An earlier version of this note kept larger photos in IndexedDB; dropped as needless once small photos were enough.

## UI
- `PlantAvatar` shows the photo cropped square, or the emoji, in cards and lists.
- Plant sheet: large photo at the top with replace and remove (both with undo), or a clear "add photo" button.
- Two buttons, camera (`capture="environment"`) and gallery: Android's photo picker alone offers no camera.
- A broken image falls back to the emoji. The import confirmation shows how many photos the backup has.
- Undoing another action keeps a photo that was changed since (`restorePlant`).
