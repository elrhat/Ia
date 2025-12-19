package com.ia.store

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import com.ia.store.ui.ResourceDetailScreen
import com.ia.store.ui.ResourceListScreen
import com.ia.store.ui.theme.IaTheme
import com.ia.store.util.CustomTabsHelper

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            IaTheme {
                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = MaterialTheme.colorScheme.background
                ) {
                    StoreApp()
                }
            }
        }
    }

    @Composable
    fun StoreApp() {
        val navController = rememberNavController()

        NavHost(
            navController = navController,
            startDestination = "resources"
        ) {
            composable("resources") {
                ResourceListScreen(
                    onResourceClick = { resourceId ->
                        navController.navigate("resource/$resourceId")
                    }
                )
            }

            composable(
                route = "resource/{resourceId}",
                arguments = listOf(navArgument("resourceId") { type = NavType.IntType })
            ) { backStackEntry ->
                val resourceId = backStackEntry.arguments?.getInt("resourceId") ?: 0
                ResourceDetailScreen(
                    resourceId = resourceId,
                    onNavigateBack = { navController.popBackStack() },
                    onOpenCheckout = { url ->
                        CustomTabsHelper.openUrl(this@MainActivity, url)
                    }
                )
            }
        }
    }
}
