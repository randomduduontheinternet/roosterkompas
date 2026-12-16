# Genereert de Roosterkompas app-iconen en splash-afbeelding.
# Ontwerp: witte kalendertegel met een kompasnaald in de app-kleuren.
# Gebruik: powershell -ExecutionPolicy Bypass -File scripts/generate-icons.ps1
Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$imageDir = Join-Path $root 'assets/images'

$indigo = [System.Drawing.Color]::FromArgb(255, 79, 70, 229)
$violet = [System.Drawing.Color]::FromArgb(255, 124, 58, 237)
$orange = [System.Drawing.Color]::FromArgb(255, 255, 107, 0)
$white = [System.Drawing.Color]::FromArgb(255, 255, 255, 255)

function New-RoundedPath {
    param([float]$X, [float]$Y, [float]$Width, [float]$Height, [float]$Radius)
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $diameter = $Radius * 2
    $path.AddArc($X, $Y, $diameter, $diameter, 180, 90)
    $path.AddArc($X + $Width - $diameter, $Y, $diameter, $diameter, 270, 90)
    $path.AddArc($X + $Width - $diameter, $Y + $Height - $diameter, $diameter, $diameter, 0, 90)
    $path.AddArc($X, $Y + $Height - $diameter, $diameter, $diameter, 90, 90)
    $path.CloseFigure()
    return $path
}

function Draw-Background {
    param([System.Drawing.Graphics]$Graphics, [int]$Size)

    $rect = New-Object System.Drawing.Rectangle(0, 0, $Size, $Size)
    $gradient = New-Object System.Drawing.Drawing2D.LinearGradientBrush($rect, $indigo, $violet, 45)
    $Graphics.FillRectangle($gradient, $rect)
    $gradient.Dispose()

    $glowOne = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(26, 255, 255, 255))
    $Graphics.FillEllipse($glowOne, -$Size * 0.28, -$Size * 0.35, $Size * 0.8, $Size * 0.8)
    $glowTwo = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(17, 255, 255, 255))
    $Graphics.FillEllipse($glowTwo, $Size * 0.62, $Size * 0.58, $Size * 0.55, $Size * 0.55)
    $glowOne.Dispose()
    $glowTwo.Dispose()
}

function Draw-Mark {
    param(
        [System.Drawing.Graphics]$Graphics,
        [float]$TileX,
        [float]$TileY,
        [float]$TileSize
    )

    $indigoBrush = New-Object System.Drawing.SolidBrush $indigo
    $orangeBrush = New-Object System.Drawing.SolidBrush $orange
    $whiteBrush = New-Object System.Drawing.SolidBrush $white

    # Kalenderringen bovenin de tegel.
    $barWidth = $TileSize * 0.085
    $barHeight = $TileSize * 0.20
    $barTop = $TileY + $TileSize * 0.10
    $barOffset = $TileSize * 0.16
    $leftBar = New-RoundedPath ($TileX + $TileSize * 0.5 - $barOffset - $barWidth / 2) $barTop $barWidth $barHeight ($barWidth / 2)
    $rightBar = New-RoundedPath ($TileX + $TileSize * 0.5 + $barOffset - $barWidth / 2) $barTop $barWidth $barHeight ($barWidth / 2)
    $Graphics.FillPath($indigoBrush, $leftBar)
    $Graphics.FillPath($indigoBrush, $rightBar)

    # Kompasring.
    $cx = $TileX + $TileSize * 0.5
    $cy = $TileY + $TileSize * 0.56
    $radius = $TileSize * 0.23
    $ringPen = New-Object System.Drawing.Pen($indigo, [float]($TileSize * 0.045))
    $Graphics.DrawEllipse($ringPen, [float]($cx - $radius), [float]($cy - $radius), [float]($radius * 2), [float]($radius * 2))

    # Kompasnaald: bovenste helft indigo, onderste helft oranje.
    $north = New-Object System.Drawing.PointF([float]$cx, [float]($cy - $radius * 0.78))
    $east = New-Object System.Drawing.PointF([float]($cx + $radius * 0.34), [float]$cy)
    $south = New-Object System.Drawing.PointF([float]$cx, [float]($cy + $radius * 0.78))
    $west = New-Object System.Drawing.PointF([float]($cx - $radius * 0.34), [float]$cy)
    $center = New-Object System.Drawing.PointF([float]$cx, [float]$cy)

    $northHalf = [System.Drawing.PointF[]]@($north, $east, $center, $west)
    $southHalf = [System.Drawing.PointF[]]@($south, $east, $center, $west)
    $Graphics.FillPolygon($indigoBrush, $northHalf)
    $Graphics.FillPolygon($orangeBrush, $southHalf)

    # Middelpunt.
    $dotRadius = $TileSize * 0.032
    $dotPen = New-Object System.Drawing.Pen($indigo, [float]($TileSize * 0.018))
    $Graphics.FillEllipse($whiteBrush, [float]($cx - $dotRadius), [float]($cy - $dotRadius), [float]($dotRadius * 2), [float]($dotRadius * 2))
    $Graphics.DrawEllipse($dotPen, [float]($cx - $dotRadius), [float]($cy - $dotRadius), [float]($dotRadius * 2), [float]($dotRadius * 2))

    $ringPen.Dispose()
    $dotPen.Dispose()
    $indigoBrush.Dispose()
    $orangeBrush.Dispose()
    $whiteBrush.Dispose()
    $leftBar.Dispose()
    $rightBar.Dispose()
    $northHalf = $null
    $southHalf = $null
}

function New-Icon {
    param(
        [int]$Size,
        [bool]$Transparent = $false,
        [float]$TileRatio = 0.64,
        [bool]$BackgroundOnly = $false
    )

    $bitmap = New-Object System.Drawing.Bitmap($Size, $Size)
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias

    if ($Transparent) {
        $graphics.Clear([System.Drawing.Color]::Transparent)
    } else {
        Draw-Background -Graphics $graphics -Size $Size
    }

    if (-not $BackgroundOnly) {
        $tileSize = $Size * $TileRatio
        $tileX = ($Size - $tileSize) / 2
        $tileY = ($Size - $tileSize) / 2
        $tilePath = New-RoundedPath $tileX $tileY $tileSize $tileSize ($tileSize * 0.24)
        $whiteBrush = New-Object System.Drawing.SolidBrush $white
        $graphics.FillPath($whiteBrush, $tilePath)
        $whiteBrush.Dispose()
        $tilePath.Dispose()

        Draw-Mark -Graphics $graphics -TileX $tileX -TileY $tileY -TileSize $tileSize
    }

    $graphics.Dispose()
    return $bitmap
}

function New-MonochromeIcon {
    param([int]$Size)

    $bitmap = New-Object System.Drawing.Bitmap($Size, $Size)
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $graphics.Clear([System.Drawing.Color]::Transparent)

    $whiteBrush = New-Object System.Drawing.SolidBrush $white
    $whitePen = New-Object System.Drawing.Pen($white, [float]($Size * 0.055))
    $whitePen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round

    # Tegelomtrek.
    $inset = $Size * 0.15
    $side = $Size - $inset * 2
    $tilePath = New-RoundedPath $inset $inset $side $side ($Size * 0.17)
    $graphics.DrawPath($whitePen, $tilePath)

    # Kalenderringen.
    $barWidth = $Size * 0.06
    $barHeight = $Size * 0.16
    $barOffset = $Size * 0.13
    $barTop = $Size * 0.105
    $leftBar = New-RoundedPath ($Size * 0.5 - $barOffset - $barWidth / 2) $barTop $barWidth $barHeight ($barWidth / 2)
    $rightBar = New-RoundedPath ($Size * 0.5 + $barOffset - $barWidth / 2) $barTop $barWidth $barHeight ($barWidth / 2)
    $graphics.FillPath($whiteBrush, $leftBar)
    $graphics.FillPath($whiteBrush, $rightBar)

    # Kompas.
    $cx = $Size * 0.5
    $cy = $Size * 0.55
    $radius = $Size * 0.19
    $ringPen = New-Object System.Drawing.Pen($white, [float]($Size * 0.042))
    $graphics.DrawEllipse($ringPen, [float]($cx - $radius), [float]($cy - $radius), [float]($radius * 2), [float]($radius * 2))

    $north = New-Object System.Drawing.PointF([float]$cx, [float]($cy - $radius * 0.78))
    $east = New-Object System.Drawing.PointF([float]($cx + $radius * 0.34), [float]$cy)
    $south = New-Object System.Drawing.PointF([float]$cx, [float]($cy + $radius * 0.78))
    $west = New-Object System.Drawing.PointF([float]($cx - $radius * 0.34), [float]$cy)
    $needle = [System.Drawing.PointF[]]@($north, $east, $south, $west)
    $graphics.FillPolygon($whiteBrush, $needle)

    $ringPen.Dispose()
    $whitePen.Dispose()
    $whiteBrush.Dispose()
    $tilePath.Dispose()
    $leftBar.Dispose()
    $rightBar.Dispose()
    $graphics.Dispose()
    return $bitmap
}

$icon = New-Icon -Size 1024
$icon.Save((Join-Path $imageDir 'icon.png'), [System.Drawing.Imaging.ImageFormat]::Png)
$icon.Dispose()

$splash = New-Icon -Size 512 -Transparent $true -TileRatio 0.84
$splash.Save((Join-Path $imageDir 'splash-icon.png'), [System.Drawing.Imaging.ImageFormat]::Png)
$splash.Dispose()

$background = New-Icon -Size 512 -BackgroundOnly $true
$background.Save((Join-Path $imageDir 'android-icon-background.png'), [System.Drawing.Imaging.ImageFormat]::Png)
$background.Dispose()

$foreground = New-Icon -Size 512 -Transparent $true -TileRatio 0.62
$foreground.Save((Join-Path $imageDir 'android-icon-foreground.png'), [System.Drawing.Imaging.ImageFormat]::Png)
$foreground.Dispose()

$monochrome = New-MonochromeIcon -Size 432
$monochrome.Save((Join-Path $imageDir 'android-icon-monochrome.png'), [System.Drawing.Imaging.ImageFormat]::Png)
$monochrome.Dispose()

$favicon = New-Icon -Size 48
$favicon.Save((Join-Path $imageDir 'favicon.png'), [System.Drawing.Imaging.ImageFormat]::Png)
$favicon.Dispose()

Write-Host 'Roosterkompas iconen gegenereerd in assets/images.'
