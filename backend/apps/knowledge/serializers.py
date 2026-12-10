from rest_framework import serializers
from .models import Article


class ArticleListSerializer(serializers.ModelSerializer):
    author_name = serializers.CharField(source='author.full_name', read_only=True)
    category_display = serializers.CharField(source='category', read_only=True)

    class Meta:
        model = Article
        fields = [
            'id', 'title', 'category', 'category_display',
            'author', 'author_name', 'is_published',
            'created_at', 'updated_at'
        ]


class ArticleDetailSerializer(serializers.ModelSerializer):
    author_name = serializers.CharField(source='author.full_name', read_only=True)

    class Meta:
        model = Article
        fields = [
            'id', 'title', 'content', 'category',
            'author', 'author_name', 'is_published',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['author', 'created_at', 'updated_at']


class ArticleCreateUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Article
        fields = ['title', 'content', 'category', 'is_published']