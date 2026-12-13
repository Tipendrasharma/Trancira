// File: backend/src/utils/transcriptMerge.js

/**
 * Merges multiple chunk transcripts, adjusts timestamps, and deduplicates boundary overlaps
 */
export function mergeChunkTranscripts(chunkResults) {
  if (!chunkResults || chunkResults.length === 0) {
    return { text: '', segments: [] };
  }

  if (chunkResults.length === 1) {
    return {
      text: chunkResults[0].text.trim(),
      segments: chunkResults[0].segments || [],
    };
  }

  const mergedSegments = [];
  let mergedFullText = '';

  for (let i = 0; i < chunkResults.length; i++) {
    const { segments = [], text = '', startOffset = 0 } = chunkResults[i];

    // 1. TIMESTAMP SHIFT: Add chunk offset to every segment
    const shiftedSegments = segments.map((seg) => ({
      start: parseFloat((seg.start + startOffset).toFixed(2)),
      end: parseFloat((seg.end + startOffset).toFixed(2)),
      text: seg.text.trim(),
    }));

    if (i === 0) {
      mergedSegments.push(...shiftedSegments);
      mergedFullText += text.trim() + ' ';
      continue;
    }

    // 2. DUPLICATE BOUNDARY DEDUPLICATION
    // Check if the starting segments of the new chunk overlap with the end of previous chunk
    const lastMergedSegment = mergedSegments[mergedSegments.length - 1];

    for (const seg of shiftedSegments) {
      // If segment starts after the previous chunk's last segment, add cleanly
      if (!lastMergedSegment || seg.start >= lastMergedSegment.end - 1) {
        // Simple word duplication check at boundary
        if (!mergedFullText.endsWith(seg.text)) {
          mergedSegments.push(seg);
          mergedFullText += seg.text + ' ';
        }
      } else {
        // If overlapping in time and text is already present, skip duplicate
        const isDuplicateText = mergedSegments.slice(-4).some((prev) => 
          prev.text.toLowerCase() === seg.text.toLowerCase() ||
          prev.text.toLowerCase().includes(seg.text.toLowerCase())
        );

        if (!isDuplicateText) {
          mergedSegments.push(seg);
          mergedFullText += seg.text + ' ';
        }
      }
    }
  }

  return {
    text: mergedFullText.trim(),
    segments: mergedSegments,
  };
}