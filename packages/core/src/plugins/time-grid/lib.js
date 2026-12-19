import {
    addDuration, assign, assignChunkId, cloneDate, createContent, createEventChunk, DAY_IN_SECONDS, eventIntersects,
    floor, max, min, subtractDay
} from '#lib';

export function createChunks(event, days, withId = true) {
    let chunks = [];
    for (let {gridColumn, gridRow, resource, start, end, disabled} of days) {
        if (!disabled && eventIntersects(event, start, end, resource)) {
            let chunk = createEventChunk(event, start, end);
            // Chunk layout
            assign(chunk, {
                gridColumn,
                gridRow,
                resource,
                top: (chunk.start - start) / 1000,
                height: (chunk.end - chunk.start) / 1000,
                maxHeight: (end - chunk.start) / 1000
            });
            if (withId) {
                assignChunkId(chunk);
            }
            chunks.push(chunk);
        }
    }
    return chunks;
}

export function groupChunks(chunks) {
    let groups = {};
    for (let chunk of chunks) {
        let {gridColumn} = chunk;
        let group = groups[gridColumn];
        let column = 0;
        if (group && chunk.start < group.end) {
            for (; column < group.columns.length; ++ column) {
                if (group.columns[column].at(-1).end <= chunk.start) {
                    break;
                }
            }
            if (chunk.end > group.end) {
                group.end = chunk.end;
            }
        } else {
            group = {
                columns: [],
                end: chunk.end
            };
        }
        if (group.columns.length < column + 1) {
            group.columns.push([]);
        }
        group.columns[column].push(chunk);
        groups[gridColumn] = group;
        // Chunk layout
        chunk.group = group;
        chunk.groupColumn = column;
    }
}

/**
 * Vertical scale of the grid: converts seconds since `slotMinTime` to pixels and back.
 * The slots of a label group (e.g. an hour) with no event in any of the days are `emptyHeight` high
 */
export function createSlotScale(chunks, count, step, periodicity, height, emptyHeight = height) {
    let groupStep = step * periodicity;
    let heights = Array(count).fill(emptyHeight);
    for (let {top, height: seconds} of chunks) {
        for (let i = floor(top / groupStep); i < count && (i * groupStep < top + seconds || i * groupStep <= top); ++i) {
            heights[i] = height;
        }
    }
    let tops = [];
    let total = 0;
    for (let slotHeight of heights) {
        tops.push(total);
        total += slotHeight * periodicity;
    }

    return {
        heights,
        toPixels(seconds) {
            let i = max(0, min(count - 1, floor(seconds / groupStep)));
            return tops[i] + (seconds - i * groupStep) / step * heights[i];
        },
        toSeconds(pixels) {
            let i = max(0, tops.findLastIndex(top => top <= pixels));
            return i * groupStep + (pixels - tops[i]) / heights[i] * step;
        }
    };
}

export function createAllDayContent(allDayContent, snippet) {
    let text = 'all-day';
    let allDay = createContent(allDayContent, () => ({text}), {html: text}, snippet);
    if (typeof allDay.content === 'string') {
        // The all-day text is rendered as HTML for backward compatibility
        allDay.content = {html: allDay.content};
    }

    return allDay;
}

export function setExtensions(mainState) {
    mainState.extensions.activeRange = (start, end) => {
        // Dependencies
        let {options: {slotMaxTime}} = mainState;
        if (slotMaxTime.days || slotMaxTime.seconds > DAY_IN_SECONDS) {
            addDuration(subtractDay(end), slotMaxTime);
            let start2 = subtractDay(cloneDate(end));
            if (start2 < start) {
                start = start2;
            }
        }
        return {start, end};
    };
}
