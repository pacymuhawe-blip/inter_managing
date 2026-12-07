<?php

// Serve the built React app while forwarding API calls to Laravel.
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/';

if (! str_starts_with($path, '/api/')) {
    $file = realpath(__DIR__.'/dist'.$path);
    $dist = realpath(__DIR__.'/dist');
    if ($path !== '/' && $file && str_starts_with($file, $dist.DIRECTORY_SEPARATOR) && is_file($file)) {
        $mime = mime_content_type($file) ?: 'application/octet-stream';
        if (str_ends_with($file, '.js')) $mime = 'application/javascript';
        if (str_ends_with($file, '.css')) $mime = 'text/css';
        header('Content-Type: '.$mime);
        readfile($file);
        return true;
    }

    readfile(__DIR__.'/dist/index.html');
    return true;
}

$target = 'http://127.0.0.1:8000'.$path;
if (! empty($_SERVER['QUERY_STRING'])) {
    $target .= '?'.$_SERVER['QUERY_STRING'];
}

$headers = [];
foreach (getallheaders() as $name => $value) {
    if (strtolower($name) !== 'host') {
        $headers[] = $name.': '.$value;
    }
}

$context = stream_context_create(['http' => [
    'method' => $_SERVER['REQUEST_METHOD'],
    'header' => implode("\r\n", $headers),
    'content' => file_get_contents('php://input'),
    'ignore_errors' => true,
]]);
$body = file_get_contents($target, false, $context);

foreach ($http_response_header ?? [] as $header) {
    if (preg_match('/^HTTP\/\S+\s+(\d+)/', $header, $match)) {
        http_response_code((int) $match[1]);
    } elseif (! preg_match('/^(transfer-encoding|content-length|connection):/i', $header)) {
        header($header);
    }
}

echo $body;
