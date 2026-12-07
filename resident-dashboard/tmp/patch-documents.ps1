$path = 'resident\documents.html'
$lines = [System.Collections.Generic.List[string]](Get-Content -LiteralPath $path)
$toastIdx = $lines.FindIndex({ param($l) $l -match 'id="toast"' })
$lines.Insert($toastIdx, '   <dialog class="drive-preview" id="drive-preview" aria-label="Document preview"></dialog>')
$lines.Insert($toastIdx, '   <div class="drive-menu" id="drive-menu" popover="auto" role="menu" aria-label="File actions"></div>')
$start = $lines.FindIndex({ param($l) $l -match 'aria-label="Building documents"' })
$lines.RemoveRange($start, 4)
$panel = @'
     <section class="page-panel drive" aria-label="Building documents">
      <div class="drive-toolbar">
       <label class="drive-search" for="drive-search-input">
        <i data-icon="search"></i>
        <input id="drive-search-input" type="search" placeholder="Search in Documents" autocomplete="off" aria-label="Search documents"/>
        <button type="button" id="drive-search-clear" class="drive-icon-btn" aria-label="Clear search" hidden>
         <i data-icon="close"></i>
        </button>
       </label>
       <div class="drive-toolbar-end">
        <label class="drive-sort">Sort by
         <select id="drive-sort" aria-label="Sort documents">
          <option value="date">Last modified</option>
          <option value="name">Name</option>
          <option value="size">File size</option>
         </select>
        </label>
        <button type="button" id="drive-view-toggle" class="drive-icon-btn" aria-label="Switch to list layout"></button>
       </div>
      </div>
      <nav class="drive-crumbs" id="drive-crumbs" aria-label="Folder path"></nav>
      <div id="drive-body"></div>
     </section>
'@
$lines.Insert($start, $panel)
Set-Content -LiteralPath $path -Value $lines -Encoding UTF8
Select-String -Path $path -Pattern 'drive-' | Select-Object -First 4 | ForEach-Object { $_.Line.Trim() }
