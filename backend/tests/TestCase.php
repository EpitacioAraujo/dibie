<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use RuntimeException;

abstract class TestCase extends BaseTestCase
{
    /**
     * RefreshDatabase apaga o banco: só roda no SQLite em memória. Sem isto, as
     * variáveis do container (DB_CONNECTION=pgsql) venciam o phpunit.xml e os
     * testes zeravam o banco de dev.
     */
    public function createApplication()
    {
        $app = parent::createApplication();
        $db = $app['config']->get('database.default');
        if ($db !== 'sqlite' || $app['config']->get("database.connections.{$db}.database") !== ':memory:') {
            throw new RuntimeException("Testes recusados: banco '{$db}' não é o SQLite em memória.");
        }

        return $app;
    }
}
