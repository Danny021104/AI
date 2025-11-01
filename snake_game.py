import pygame
import random
import sys

# Initialize Pygame
pygame.init()

# Constants
WINDOW_WIDTH = 800
WINDOW_HEIGHT = 600
GRID_SIZE = 20
GRID_WIDTH = WINDOW_WIDTH // GRID_SIZE
GRID_HEIGHT = WINDOW_HEIGHT // GRID_SIZE

# Colors
BLACK = (0, 0, 0)
WHITE = (255, 255, 255)
RED = (255, 0, 0)
GREEN = (0, 255, 0)

# Initialize the window
screen = pygame.display.set_mode((WINDOW_WIDTH, WINDOW_HEIGHT))
pygame.display.set_caption('Snake Game')

class Snake:
    def __init__(self):
        self.body = [(GRID_WIDTH // 2, GRID_HEIGHT // 2)]
        self.direction = (1, 0)  # Start moving right
        self.grow = False

    def move(self):
        head = self.body[0]
        new_head = (head[0] + self.direction[0], head[1] + self.direction[1])
        
        # Check for wall collision
        if (new_head[0] < 0 or new_head[0] >= GRID_WIDTH or 
            new_head[1] < 0 or new_head[1] >= GRID_HEIGHT):
            return False
        
        # Check for self collision
        if new_head in self.body[:-1]:
            return False
        
        self.body.insert(0, new_head)
        if not self.grow:
            self.body.pop()
        else:
            self.grow = False
        return True

    def change_direction(self, new_direction):
        # Prevent 180-degree turns
        opposite_directions = {
            (0, -1): (0, 1),   # up vs down
            (0, 1): (0, -1),   # down vs up
            (-1, 0): (1, 0),   # left vs right
            (1, 0): (-1, 0)    # right vs left
        }
        if new_direction != opposite_directions.get(self.direction):
            self.direction = new_direction

def spawn_food(snake):
    while True:
        food = (random.randint(0, GRID_WIDTH - 1), 
                random.randint(0, GRID_HEIGHT - 1))
        if food not in snake.body:
            return food

def main():
    clock = pygame.time.Clock()
    snake = Snake()
    food = spawn_food(snake)
    score = 0
    game_speed = 10  # Initial speed (frames per second)

    while True:
        for event in pygame.event.get():
            if event.type == pygame.QUIT:
                pygame.quit()
                sys.exit()
            elif event.type == pygame.KEYDOWN:
                if event.key == pygame.K_UP:
                    snake.change_direction((0, -1))
                elif event.key == pygame.K_DOWN:
                    snake.change_direction((0, 1))
                elif event.key == pygame.K_LEFT:
                    snake.change_direction((-1, 0))
                elif event.key == pygame.K_RIGHT:
                    snake.change_direction((1, 0))

        # Move snake
        if not snake.move():
            break  # Game over

        # Check for food collision
        if snake.body[0] == food:
            snake.grow = True
            food = spawn_food(snake)
            score += 1
            game_speed = min(20, 10 + score // 5)  # Increase speed up to a limit

        # Draw everything
        screen.fill(BLACK)
        
        # Draw food
        food_rect = pygame.Rect(
            food[0] * GRID_SIZE, 
            food[1] * GRID_SIZE, 
            GRID_SIZE, 
            GRID_SIZE
        )
        pygame.draw.rect(screen, RED, food_rect)
        
        # Draw snake
        for segment in snake.body:
            segment_rect = pygame.Rect(
                segment[0] * GRID_SIZE, 
                segment[1] * GRID_SIZE, 
                GRID_SIZE, 
                GRID_SIZE
            )
            pygame.draw.rect(screen, GREEN, segment_rect)
        
        pygame.display.flip()
        clock.tick(game_speed)

    # Game Over screen
    font = pygame.font.Font(None, 74)
    text = font.render(f'Game Over! Score: {score}', True, WHITE)
    text_rect = text.get_rect(center=(WINDOW_WIDTH/2, WINDOW_HEIGHT/2))
    screen.blit(text, text_rect)
    pygame.display.flip()
    
    # Wait for a moment before closing
    pygame.time.wait(2000)
    pygame.quit()
    sys.exit()

if __name__ == "__main__":
    main()
    