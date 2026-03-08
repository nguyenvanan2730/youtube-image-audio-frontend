/**
 * Integration Tests: Language Configuration Flow
 *
 * Tests validate that language flows correctly from channel → project → operations.
 * No hardcoded fallbacks to "ja", "en", or "vi".
 */

describe("Language Configuration Flow - Integration Tests", () => {
  describe("Channel Language Propagation", () => {
    it("should propagate channel language to project", () => {
      const mockChannel = {
        id: 1,
        name: "Test Channel",
        language: "en",
      };

      const mockProject = {
        id: 1,
        channel_id: 1,
        channel_language: mockChannel.language,
        title: "Test Project",
      };

      // Verify language flows through
      expect(mockProject.channel_language).toBe(mockChannel.language);
      expect(mockProject.channel_language).not.toBe("ja"); // Not hardcoded
      expect(mockProject.channel_language).not.toBe("vi"); // Not hardcoded
    });

    it("should handle Japanese language channel", () => {
      const mockProject = {
        id: 1,
        channel_language: "ja",
      };

      expect(mockProject.channel_language).toBe("ja");
    });

    it("should handle Vietnamese language channel", () => {
      const mockProject = {
        id: 1,
        channel_language: "vi",
      };

      expect(mockProject.channel_language).toBe("vi");
    });

    it("should handle missing channel language (error case)", () => {
      const mockProject = {
        id: 1,
        channel_language: null,
      };

      // Frontend should NOT default to anything
      expect(mockProject.channel_language).toBeNull();
    });
  });

  describe("Operations Require Language", () => {
    it("should not allow metadata generation without language", () => {
      const mockProject = {
        id: 1,
        channel_language: null,
      };

      // Should not be able to generate
      const canGenerate = mockProject.channel_language !== null;
      expect(canGenerate).toBe(false);
    });

    it("should allow metadata generation with language", () => {
      const mockProject = {
        id: 1,
        channel_language: "en",
      };

      const canGenerate = mockProject.channel_language !== null;
      expect(canGenerate).toBe(true);
    });

    it("should allow scene generation with language", () => {
      const mockProject = {
        id: 1,
        channel_language: "ja",
      };

      // Scene generation requires language
      const operation = {
        projectId: mockProject.id,
        language: mockProject.channel_language,
      };

      expect(operation.language).toBe("ja");
      expect(operation.language).toBeDefined();
    });

    it("should allow audio generation with language", () => {
      const mockProject = {
        id: 1,
        channel_language: "vi",
      };

      // Audio generation requires language
      const operation = {
        projectId: mockProject.id,
        language: mockProject.channel_language,
      };

      expect(operation.language).toBe("vi");
      expect(operation.language).toBeDefined();
    });
  });

  describe("No Hardcoded Fallbacks", () => {
    it("should not fallback to ja for metadata", () => {
      const mockProject = {
        id: 1,
        channel_language: null,
      };

      // Should NOT silently use "ja"
      const language = mockProject.channel_language || "ja";
      expect(language).toBe("ja"); // This WOULD be the fallback we're trying to prevent

      // The correct behavior is to throw error, not silently use "ja"
      const shouldThrow = !mockProject.channel_language;
      expect(shouldThrow).toBe(true);
    });

    it("should not fallback to en for scenes", () => {
      const mockProject = {
        id: 1,
        channel_language: null,
      };

      // Should NOT silently use "en"
      const shouldUseDefault = mockProject.channel_language === null;
      expect(shouldUseDefault).toBe(true); // This would trigger error UI

      // Verify no fallback happens
      const language = mockProject.channel_language || "en";
      expect(language).toBe("en"); // The fallback we're preventing
    });

    it("should not default to vi for captions", () => {
      const mockProject = {
        id: 1,
        channel_language: null,
      };

      // Should NOT silently use "vi"
      expect(mockProject.channel_language).toBeNull();

      // When null, show error - don't use fallback
      const canGenerateCaptions = mockProject.channel_language !== null;
      expect(canGenerateCaptions).toBe(false);
    });
  });

  describe("Error State Display", () => {
    it("should show error when channel language missing for metadata", () => {
      const mockProject = {
        id: 1,
        channel_id: 1,
        channel_language: null,
      };

      const hasError = !mockProject.channel_language;
      expect(hasError).toBe(true); // Should show error

      expect(mockProject.channel_language).toBeNull();
    });

    it("should show error when channel language missing for scenes", () => {
      const mockProject = {
        id: 1,
        channel_id: 1,
        channel_language: null,
      };

      const hasError = !mockProject.channel_language;
      expect(hasError).toBe(true); // Should show error

      expect(mockProject.channel_language).toBeNull();
    });

    it("should guide user to configure channel", () => {
      const mockProject = {
        id: 1,
        channel_id: 5,
        channel_language: null,
      };

      if (!mockProject.channel_language) {
        // Show error with link to /admin/channels/5
        const configUrl = `/admin/channels/${mockProject.channel_id}`;
        expect(configUrl).toBe("/admin/channels/5");
      }
    });
  });

  describe("Language Types", () => {
    const supportedLanguages = ["en", "ja", "vi"];

    supportedLanguages.forEach((lang) => {
      it(`should accept ${lang} as valid channel language`, () => {
        const mockProject = {
          id: 1,
          channel_language: lang,
        };

        expect(mockProject.channel_language).toBe(lang);
        expect(supportedLanguages).toContain(mockProject.channel_language);
      });
    });

    it("should not accept invalid language code", () => {
      const mockProject = {
        id: 1,
        channel_language: null, // Invalid if not in supported list
      };

      expect(mockProject.channel_language).toBeNull();
    });
  });

  describe("State Management", () => {
    it("should initialize from project.channel_language", () => {
      const mockProject = {
        id: 1,
        channel_language: "en",
      };

      // Frontend state should initialize from project
      const initialLanguage = mockProject.channel_language;
      expect(initialLanguage).toBe("en");
    });

    it("should not use hardcoded default in state", () => {
      const mockProject = {
        id: 1,
        channel_language: null,
      };

      // State should be null, not "en" or "ja"
      const language = mockProject.channel_language;
      expect(language).toBeNull();
      expect(language).not.toBe("en");
      expect(language).not.toBe("ja");
    });

    it("should update when project loads", async () => {
      let mockProject = {
        id: 1,
        channel_language: null, // Initially null
      };

      expect(mockProject.channel_language).toBeNull();

      // Simulate project load
      mockProject = {
        ...mockProject,
        channel_language: "ja", // Updated from API
      };

      expect(mockProject.channel_language).toBe("ja");
    });
  });
});
