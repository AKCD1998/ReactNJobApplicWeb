import { useEffect, useState } from "react";

const photoTypes = "image/jpeg,image/png,image/webp";

export default function ApplicantPhotoSection({ photo, error, disabled, onSelect }) {
  const [preview, setPreview] = useState("");
  useEffect(() => {
    const url = photo ? URL.createObjectURL(photo) : "";
    setPreview(url);
    return () => { if (url) URL.revokeObjectURL(url); };
  }, [photo]);

  function select(event) {
    const input = event.currentTarget;
    if (input.files?.[0]) onSelect(input.files[0]);
    input.value = "";
  }

  return (
    <fieldset className="question-block photo-block" disabled={disabled}>
      <legend className="question-label">รูปถ่ายหน้าตรง (ถ้ามี)</legend>
      <p id="photo-help">JPG, PNG หรือ WebP ไม่เกิน 5 MB</p>
      <div className="photo-choices">
        <label className="photo-picker" htmlFor="photoLibrary">
          เลือกรูป
          <input id="photoLibrary" type="file" accept={photoTypes} onChange={select} aria-describedby="photo-help" />
        </label>
        <label className="photo-picker" htmlFor="photoCamera">
          ถ่ายรูป
          <input id="photoCamera" type="file" accept="image/*" capture="user" onChange={select}
            aria-describedby="photo-help" />
        </label>
        {photo && <button className="photo-remove" type="button" onClick={() => onSelect(null)}>นำรูปออก</button>}
      </div>
      {photo && preview && <img className="photo-thumbnail" src={preview} alt="ตัวอย่างรูปถ่ายที่เลือก" />}
      {error && <div className="error-text" role="alert">{error.message}</div>}
    </fieldset>
  );
}
