<?php

namespace App\Console\Commands;

use App\Models\Line;
use App\Models\SearchedRoute;
use App\Models\Stop;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

#[Signature('sitemap:generate
    {path? : Fichier de sortie (par défaut SITEMAP_PATH)}
    {--url=https://quelbus.ci : Adresse du site}')]
#[Description('Génère le sitemap du front : pages fixes, lignes, arrêts et trajets souvent recherchés')]
class GenerateSitemap extends Command
{
    public function handle(): int
    {
        $base = rtrim($this->option('url'), '/');
        $paths = ['/', '/recherche', '/lignes', '/application', '/parcours', '/a-propos', '/contact'];

        Line::query()->orderBy('id')->each(function (Line $line) use (&$paths) {
            $paths[] = '/lignes/'.$line->slug;
        });
        Stop::query()->orderBy('id')->each(function (Stop $stop) use (&$paths) {
            $paths[] = '/arrets/'.$stop->slug;
        });
        SearchedRoute::query()
            ->where('searches_count', '>=', SearchedRoute::SITEMAP_MIN_SEARCHES)
            ->orderByDesc('searches_count')
            ->orderBy('id')
            ->each(function (SearchedRoute $route) use (&$paths) {
                $paths[] = '/trajets/'.$route->slug;
            });

        $xml = '<?xml version="1.0" encoding="UTF-8"?>'."\n";
        $xml .= '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'."\n";
        foreach ($paths as $path) {
            $xml .= '  <url><loc>'.htmlspecialchars($base.$path, ENT_XML1).'</loc></url>'."\n";
        }
        $xml .= "</urlset>\n";

        $path = $this->argument('path') ?: config('app.sitemap_path');
        if (is_file($path) && file_get_contents($path) === $xml) {
            $this->info("Sitemap inchangé ({$path}).");

            return self::SUCCESS;
        }

        // Fichier temporaire puis renommage : un robot ne lit jamais un sitemap à moitié écrit
        $tmp = $path.'.tmp';
        if (file_put_contents($tmp, $xml) === false || ! rename($tmp, $path)) {
            @unlink($tmp);
            $this->error("Impossible d'écrire dans {$path}.");

            return self::FAILURE;
        }

        $this->info(count($paths)." adresses écrites dans {$path}.");

        return self::SUCCESS;
    }
}
