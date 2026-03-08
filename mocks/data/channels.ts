import type { Channel } from "@/lib/api";

export const mockChannels: Channel[] = [
  {
    id: 1,
    name: "JTalk",
    description: "Japanese conversation lessons for beginners",
    language: "ja",
    project_count: 12,
    user_role: "owner",
    is_active: true,
  },
  {
    id: 2,
    name: "QuietShift",
    description: "Peaceful Japanese learning with calm narration",
    language: "ja",
    project_count: 10,
    user_role: "owner",
    is_active: true,
  },
  {
    id: 3,
    name: "CustomChannel",
    description: "Custom Japanese content channel",
    language: "ja",
    project_count: 3,
    user_role: "editor",
    is_active: true,
  },
];

export interface Character {
  id: string;
  name: string;
  file: string;
}

export const mockCharacters: Record<string, Character[]> = {
  "channel-1-jtalk": [
    {
      id: "char-1",
      name: "Standard Character",
      file: "jtalk-character.json",
    },
    {
      id: "char-2",
      name: "Short Form Character",
      file: "jtalk-character-short.json",
    },
  ],
  "channel-2-quietshift": [
    {
      id: "char-3",
      name: "Quiet Character",
      file: "quietshift-character.json",
    },
  ],
  "channel-3-custom": [
    {
      id: "char-4",
      name: "Custom Character",
      file: "custom-character.json",
    },
  ],
};
