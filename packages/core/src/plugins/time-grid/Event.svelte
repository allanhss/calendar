<script>
    import {getContext} from 'svelte';
    import {InteractableEvent} from '#components';

    let {chunk} = $props();

    let {options: {slotEventOverlap, slotHeight}} = $derived(getContext('state'));
    let {slotScale} = $derived(getContext('view-state'));

    // Style
    let styles = $derived(style => {
        let top = slotScale.toPixels(chunk.top);
        let height = slotScale.toPixels(chunk.top + chunk.height) - top || slotHeight;
        let maxHeight = slotScale.toPixels(chunk.top + chunk.maxHeight) - top;
        style['grid-column'] = chunk.gridColumn;
        style['inset-block-start'] = `${top}px`;
        style['min-block-size'] = `${height}px`;
        style['block-size'] = `${height}px`;
        style['max-block-size'] = `${maxHeight}px`;
        let maxWidth = '100% - var(--ec-event-col-gap)';
        if (chunk.group) {
            let groupColumns = chunk.group.columns.length;
            style['z-index'] = `${chunk.groupColumn + 1}`;
            style['inset-inline-start'] = `calc((${maxWidth}) / ${groupColumns} * ${chunk.groupColumn})`;
            style['inline-size'] = `calc((${maxWidth}) / ${groupColumns} * ${(slotEventOverlap ? 0.5 * (1 + groupColumns - chunk.groupColumn) : 1)})`;
        }
        return style;
    });
</script>

<InteractableEvent {chunk} {styles} axis="y" />
