import { useState } from 'react';

export function PlantAvatar({ plant, className = '' }) {
  const [failedPhoto, setFailedPhoto] = useState(null);
  const showPhoto = Boolean(plant.photo) && failedPhoto !== plant.photo;

  return (
    <div
      aria-hidden="true"
      className={`shrink-0 flex items-center justify-center overflow-hidden ${className}`}
    >
      {showPhoto ? (
        <img
          src={plant.photo}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailedPhoto(plant.photo)}
          className="w-full h-full object-cover"
        />
      ) : (
        plant.emoji
      )}
    </div>
  );
}
