/**
 * MissingChannelLanguageError Component
 *
 * Displays a user-friendly error state when a project's channel
 * has no language configured. Language is REQUIRED for all operations.
 */

import Link from "next/link";
import { AlertCircle } from "lucide-react";

interface MissingChannelLanguageErrorProps {
  channelId?: number;
  projectId?: number;
  operation?: string;
}

export function MissingChannelLanguageError({
  channelId,
  projectId,
  operation = "this operation",
}: MissingChannelLanguageErrorProps) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] px-4 py-8">
      <div className="max-w-md w-full">
        {/* Error Icon */}
        <div className="flex justify-center mb-4">
          <div className="rounded-full bg-red-50 p-3">
            <AlertCircle className="h-8 w-8 text-red-600" />
          </div>
        </div>

        {/* Error Title */}
        <h1 className="text-2xl font-bold text-center text-gray-900 mb-2">
          Channel Language Not Configured
        </h1>

        {/* Error Message */}
        <p className="text-center text-gray-600 mb-4">
          This project&apos;s channel has no language setting. Language is required
          for {operation}.
        </p>

        {/* Additional Context */}
        <div className="bg-gray-50 rounded-lg p-4 mb-6">
          <p className="text-sm text-gray-700">
            <strong>What you need to do:</strong>
          </p>
          <ul className="text-sm text-gray-600 mt-2 space-y-1 list-disc list-inside">
            <li>Go to Admin settings</li>
            <li>Select your channel</li>
            <li>Set the language (e.g., English, Japanese, Vietnamese)</li>
            <li>Save changes</li>
            <li>Return to this page</li>
          </ul>
        </div>

        {/* Action Button */}
        <div className="flex flex-col gap-3">
          <Link
            href={channelId ? `/admin/channels/${channelId}` : "/admin/channels"}
            className="inline-flex items-center justify-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Configure Channel Language
          </Link>

          {projectId && (
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Try Again
            </button>
          )}
        </div>

        {/* Help Text */}
        <p className="text-xs text-gray-500 text-center mt-6">
          Language is the foundation for all content generation: scripts,
          scenes, audio, metadata, and subtitles all require it.
        </p>
      </div>
    </div>
  );
}

export default MissingChannelLanguageError;
