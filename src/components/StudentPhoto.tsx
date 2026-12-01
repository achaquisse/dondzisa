import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import * as studentProfile from "../data/studentProfile.ts";
import { display } from "./render.ts";

type StudentPhotoProps = {
  centre?: string | null;
  studentId?: string;
  name?: string;
  ini?: string;
};

export function StudentPhoto({ student }: { student: StudentPhotoProps }) {
  const { centre, studentId, name, ini } = student;
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const { data: imageUrl } = useQuery({
    queryKey: ["student-photo", centre, studentId],
    queryFn: async () =>
      studentProfile.imageDataUrl(
        await studentProfile.getStudentPhoto(centre!, studentId!),
      ),
    enabled: !!centre && !!studentId,
    staleTime: Infinity,
    retry: false,
  });

  return imageUrl && imageUrl !== failedUrl ? (
    <img
      src={imageUrl}
      alt={name || ""}
      onError={() => setFailedUrl(imageUrl)}
      style={{
        width: "100%",
        height: "100%",
        objectFit: "cover",
        display: "block",
      }}
    />
  ) : (
    display(ini)
  );
}
